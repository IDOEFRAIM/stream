const asyncHandler = require('express-async-handler');
const Campaign = require('../models/Campaign');
const AdEvent = require('../models/AdEvent');
const AdRequestLog = require('../models/AdRequestLog');
const Video = require('../models/Video');
const RevenueEntry = require('../models/RevenueEntry');
const { resolveCountry } = require('../utils/geo');

// Hypothèse de CPM (revenu pour 1000 impressions) utilisée pour estimer les
// revenus publicitaires à répartir avec les producteurs ET pour décrémenter
// le budget d'une campagne, faute d'un système de facturation réel côté
// annonceurs en V1. À remplacer par le montant effectivement facturé une
// fois la régie monétisée directement.
const ESTIMATED_CPM_CENTS_XOF = 200000; // 2 000 XOF pour 1000 impressions, en centimes

// GET /api/ads/serve?type=banner|preroll&placement=...&category=&region=&connectionType=
// Sélectionne une campagne active correspondant au contexte de diffusion.
// Aucune authentification : appelée à chaque affichage de page, doit rester rapide.
const serveAd = asyncHandler(async (req, res) => {
  const { type, placement, category = '', region = '', connectionType = '' } = req.query;

  if (!type || !placement) {
    res.status(400);
    throw new Error('type et placement sont requis');
  }

  const now = new Date();

  const candidates = await Campaign.find({
    status: 'active',
    type,
    placement,
    $or: [{ targetCategory: '' }, { targetCategory: category }],
    $and: [
      { $or: [{ targetRegion: '' }, { targetRegion: region }] },
      { $or: [{ targetConnectionType: '' }, { targetConnectionType: connectionType }] },
      { $or: [{ startDate: null }, { startDate: { $lte: now } }] },
      { $or: [{ endDate: null }, { endDate: { $gte: now } }] },
    ],
  })
    .select('title type mediaUrl clickThroughUrl durationSeconds')
    .limit(20);

  // Journal léger pour le Fill Rate (voir AdRequestLog) : une entrée par
  // appel, qu'une pub ait été trouvée ou non. Non-bloquant pour la réponse.
  AdRequestLog.create({ type, placement, category, region, connectionType, filled: candidates.length > 0 }).catch(
    () => {}
  );

  if (candidates.length === 0) {
    return res.status(204).end(); // aucune pub disponible, le front n'affiche rien
  }

  // Rotation équitable entre annonceurs concurrents sur le même emplacement
  const chosen = candidates[Math.floor(Math.random() * candidates.length)];

  res.json({
    id: chosen._id,
    type: chosen.type,
    title: chosen.title,
    mediaUrl: chosen.mediaUrl,
    clickThroughUrl: chosen.clickThroughUrl,
    durationSeconds: chosen.durationSeconds,
    skipAfterSeconds: 5,
  });
});

// POST /api/ads/:id/track  body: { type: 'impression' | 'click', videoId?, placement? }
const trackEvent = asyncHandler(async (req, res) => {
  const { type, videoId = null, placement = '' } = req.body;

  if (!['impression', 'click'].includes(type)) {
    res.status(400);
    throw new Error('type invalide');
  }

  const counterField = type === 'impression' ? 'impressions' : 'clicks';
  const spendIncrement = type === 'impression' ? Math.round(ESTIMATED_CPM_CENTS_XOF / 1000) : 0;

  const campaign = await Campaign.findByIdAndUpdate(
    req.params.id,
    { $inc: { [counterField]: 1, spentEstimate: spendIncrement } },
    { new: true }
  );

  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }

  await AdEvent.create({
    campaign: campaign._id,
    type,
    video: videoId,
    placement,
    country: resolveCountry(req.ip),
  });

  // Coupe automatiquement la diffusion dès que le budget ou le plafond
  // d'impressions est atteint — toujours 'paused' (réversible), jamais
  // 'rejected' : l'annonceur peut recharger son budget et repartir.
  if (campaign.status === 'active') {
    let pauseReason = null;
    if (campaign.budget > 0 && campaign.spentEstimate >= campaign.budget) {
      pauseReason = 'budget_exhausted';
    } else if (campaign.impressionCap > 0 && campaign.impressions >= campaign.impressionCap) {
      pauseReason = 'impression_cap';
    }
    if (pauseReason) {
      campaign.status = 'paused';
      campaign.pausedReason = pauseReason;
      campaign.pausedAt = new Date();
      await campaign.save();
    }
  }

  // Hub Producteurs : une pub pre-roll diffusée devant l'œuvre d'un
  // producteur partenaire lui crédite sa part estimée, immédiatement et de
  // façon transparente (visible ensuite dans son espace producteur).
  if (type === 'impression' && placement === 'preroll' && videoId) {
    const video = await Video.findById(videoId).select('producer revenueSharePercent');
    if (video?.producer && video.revenueSharePercent > 0) {
      const amount = Math.round((ESTIMATED_CPM_CENTS_XOF / 1000) * (video.revenueSharePercent / 100));
      await RevenueEntry.create({ producer: video.producer, video: video._id, source: 'ad_impression', amount });
    }
  }

  res.status(204).end();
});

module.exports = { serveAd, trackEvent };
