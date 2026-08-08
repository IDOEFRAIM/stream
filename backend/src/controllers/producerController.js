const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');
const Producer = require('../models/Producer');
const Video = require('../models/Video');
const RevenueEntry = require('../models/RevenueEntry');
const { recordAudit } = require('../utils/audit');

// POST /api/producers — candidature publique, aucune authentification requise
// (même logique que Campaign : le moins de friction possible pour une PME
// ou un réalisateur indépendant qui découvre l'offre).
const submitApplication = asyncHandler(async (req, res) => {
  const { fullName, companyName = '', email, phone = '', contentType, catalogDescription, portfolioUrl = '' } =
    req.body;

  if (!fullName || !email || !contentType || !catalogDescription) {
    res.status(400);
    throw new Error('Champs requis manquants');
  }

  const producer = await Producer.create({
    fullName,
    companyName,
    email,
    phone,
    contentType,
    catalogDescription,
    portfolioUrl,
    status: 'pending',
  });

  res.status(201).json({
    id: producer._id,
    status: producer.status,
    message: 'Candidature reçue, notre équipe vous recontacte sous 72h',
  });
});

// GET /api/producers?status= (admin) — enrichi du volume de trafic généré
// (vues cumulées de leurs vidéos) pour l'annuaire partenaires.
const listProducers = asyncHandler(async (req, res) => {
  const { status } = req.query;
  const filter = status ? { status } : {};
  const producers = await Producer.find(filter).sort({ createdAt: -1 }).lean();

  const traffic = await Video.aggregate([
    { $match: { producer: { $in: producers.map((p) => p._id) } } },
    { $group: { _id: '$producer', videoCount: { $sum: 1 }, totalViews: { $sum: '$views' } } },
  ]);
  const trafficByProducer = new Map(traffic.map((t) => [String(t._id), t]));

  const enriched = producers.map((p) => ({
    ...p,
    videoCount: trafficByProducer.get(String(p._id))?.videoCount || 0,
    totalViews: trafficByProducer.get(String(p._id))?.totalViews || 0,
  }));

  res.json(enriched);
});

// PATCH /api/producers/:id (admin) — approuver/rejeter, fixer la part de revenus
const updateProducerStatus = asyncHandler(async (req, res) => {
  const { status, revenueSharePercent, rejectionReason } = req.body;
  const producer = await Producer.findById(req.params.id);

  if (!producer) {
    res.status(404);
    throw new Error('Producteur introuvable');
  }

  if (revenueSharePercent != null) producer.revenueSharePercent = revenueSharePercent;
  if (rejectionReason) producer.rejectionReason = rejectionReason;
  if (status) producer.status = status;

  await producer.save();

  if (status === 'approved' || status === 'rejected') {
    await recordAudit(req, {
      action: status === 'approved' ? 'producer.approve' : 'producer.reject',
      targetType: 'Producer',
      targetId: producer._id,
      reason: rejectionReason,
      metadata: { fullName: producer.fullName, email: producer.email },
    });
  }

  res.json(producer);
});

// PATCH /api/producers/:id/tag (admin) — Vérifié / Partenaire Premium /
// Suspendu (fraude, litige de droits). Un passage à 'suspended' suspend en
// cascade toutes les vidéos de ce producteur (retrait immédiat du catalogue).
const setProducerTag = asyncHandler(async (req, res) => {
  const { tag, reason = '' } = req.body;
  if (!['none', 'verified', 'premium', 'suspended'].includes(tag)) {
    res.status(400);
    throw new Error('Tag invalide');
  }

  const producer = await Producer.findById(req.params.id);
  if (!producer) {
    res.status(404);
    throw new Error('Producteur introuvable');
  }

  producer.tag = tag;
  producer.tagReason = reason;
  await producer.save();

  let suspendedCount = 0;
  if (tag === 'suspended') {
    const result = await Video.updateMany(
      { producer: producer._id, 'moderation.suspended': { $ne: true } },
      {
        $set: {
          'moderation.suspended': true,
          'moderation.category': null,
          'moderation.reason': `Producteur suspendu : ${reason || 'sans motif détaillé'}`,
          'moderation.suspendedAt': new Date(),
          'moderation.suspendedBy': req.user._id,
        },
      }
    );
    suspendedCount = result.modifiedCount;
  }

  await recordAudit(req, {
    action: 'producer.set_tag',
    targetType: 'Producer',
    targetId: producer._id,
    reason,
    metadata: { email: producer.email, tag, videosSuspended: suspendedCount },
  });

  res.json({ producer, videosSuspended: suspendedCount });
});

// GET /api/producers/:id/revenue (admin) — synthèse pour le rapport de reversement
const getProducerRevenue = asyncHandler(async (req, res) => {
  const producerId = new mongoose.Types.ObjectId(req.params.id);
  const [summary, entries] = await Promise.all([
    RevenueEntry.aggregate([
      { $match: { producer: producerId } },
      { $group: { _id: '$status', total: { $sum: '$amount' }, count: { $sum: 1 } } },
    ]),
    RevenueEntry.find({ producer: req.params.id }).populate('video', 'title').sort({ createdAt: -1 }).limit(100),
  ]);

  const accrued = summary.find((s) => s._id === 'accrued') || { total: 0, count: 0 };
  const paid = summary.find((s) => s._id === 'paid') || { total: 0, count: 0 };

  res.json({
    accruedTotal: accrued.total,
    accruedCount: accrued.count,
    paidTotal: paid.total,
    paidCount: paid.count,
    entries,
  });
});

// PATCH /api/producers/:id/revenue/settle (admin) — valide le versement : bascule
// toutes les entrées 'accrued' en 'paid' (paiement effectué hors-plateforme,
// Mobile Money — même logique de confirmation manuelle que Campaign.approve).
const settleProducerRevenue = asyncHandler(async (req, res) => {
  const result = await RevenueEntry.updateMany(
    { producer: req.params.id, status: 'accrued' },
    { $set: { status: 'paid' } }
  );

  await recordAudit(req, {
    action: 'producer.revenue_settle',
    targetType: 'Producer',
    targetId: req.params.id,
    metadata: { entriesSettled: result.modifiedCount },
  });

  res.json({ entriesSettled: result.modifiedCount });
});

module.exports = {
  submitApplication,
  listProducers,
  updateProducerStatus,
  setProducerTag,
  getProducerRevenue,
  settleProducerRevenue,
};
