const asyncHandler = require('express-async-handler');
const Advertiser = require('../models/Advertiser');
const Campaign = require('../models/Campaign');
const { recordAudit } = require('../utils/audit');

// PATCH /api/advertisers/:id/tag (admin) — Vérifié / Partenaire Premium /
// Suspendu (fraude au clic, litige). Un passage à 'suspended' met en pause
// TOUTES les campagnes actives de cet annonceur en cascade, immédiatement.
const setAdvertiserTag = asyncHandler(async (req, res) => {
  const { tag, reason = '' } = req.body;
  if (!['none', 'verified', 'premium', 'suspended'].includes(tag)) {
    res.status(400);
    throw new Error('Tag invalide');
  }

  const advertiser = await Advertiser.findById(req.params.id);
  if (!advertiser) {
    res.status(404);
    throw new Error('Annonceur introuvable');
  }

  advertiser.tag = tag;
  advertiser.tagReason = reason;
  await advertiser.save();

  let pausedCount = 0;
  if (tag === 'suspended') {
    const result = await Campaign.updateMany(
      { advertiserEmail: advertiser.email, status: 'active' },
      { $set: { status: 'paused', pausedReason: 'manual', pausedAt: new Date(), pausedBy: req.user._id } }
    );
    pausedCount = result.modifiedCount;
  }

  await recordAudit(req, {
    action: 'advertiser.set_tag',
    targetType: 'Advertiser',
    targetId: advertiser._id,
    reason,
    metadata: { email: advertiser.email, tag, campaignsPaused: pausedCount },
  });

  res.json({ advertiser, campaignsPaused: pausedCount });
});

module.exports = { setAdvertiserTag };
