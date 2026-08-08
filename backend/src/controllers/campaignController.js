const path = require('path');
const asyncHandler = require('express-async-handler');
const Campaign = require('../models/Campaign');
const Advertiser = require('../models/Advertiser');
const { enqueueAdCompress } = require('../queues/mediaQueue');
const { recordAudit } = require('../utils/audit');

const AD_CDN_BASE_URL = process.env.AD_CDN_BASE_URL || 'http://localhost:5000/ads-media';

// POST /api/campaigns — soumission publique, aucune authentification requise :
// on veut le moins de friction possible pour une PME locale qui teste l'offre.
// La campagne part toujours en statut 'pending', validée manuellement ensuite.
const submitCampaign = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Un visuel (bannière) ou un spot vidéo est requis');
  }

  const {
    advertiserName,
    advertiserEmail,
    advertiserPhone = '',
    title,
    description = '',
    type,
    placement,
    targetCategory = '',
    clickThroughUrl,
  } = req.body;

  if (!advertiserName || !advertiserEmail || !title || !type || !placement || !clickThroughUrl) {
    res.status(400);
    throw new Error('Champs requis manquants');
  }

  const email = advertiserEmail.toLowerCase().trim();

  // Un annonceur suspendu (fraude, litige) ne peut pas contourner le blocage
  // en soumettant une nouvelle campagne sous la même adresse.
  const existingAdvertiser = await Advertiser.findOne({ email });
  if (existingAdvertiser?.tag === 'suspended') {
    res.status(403);
    throw new Error('Ce compte annonceur est suspendu. Contactez le support.');
  }

  const campaign = await Campaign.create({
    advertiserName,
    advertiserEmail: email,
    advertiserPhone,
    title,
    description,
    type,
    placement,
    targetCategory,
    clickThroughUrl,
    rawMediaPath: req.file.path,
    rawMediaMimeType: req.file.mimetype,
    status: 'pending',
  });

  // Crée la fiche annonceur au premier contact (voir Advertiser.js) — c'est
  // elle qui alimente l'annuaire admin, pas une inscription explicite.
  await Advertiser.updateOne(
    { email },
    { $setOnInsert: { email, name: advertiserName, phone: advertiserPhone } },
    { upsert: true }
  );

  res.status(201).json({
    id: campaign._id,
    status: campaign.status,
    message: 'Demande de campagne reçue, en attente de validation',
  });
});

// GET /api/campaigns?status=&advertiserEmail= (admin)
const listCampaigns = asyncHandler(async (req, res) => {
  const { status, advertiserEmail } = req.query;
  const filter = {};
  if (status) filter.status = status;
  if (advertiserEmail) filter.advertiserEmail = advertiserEmail.toLowerCase();
  const campaigns = await Campaign.find(filter).sort({ createdAt: -1 });
  res.json(campaigns);
});

// PATCH /api/campaigns/:id/approve (admin) — valide une campagne pending ou
// revision_requested. Le paiement Mobile Money est simulé par ce passage
// manuel (le budget est saisi séparément via editCampaign, avant ou après).
const approveCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }
  if (!['pending', 'revision_requested'].includes(campaign.status)) {
    res.status(400);
    throw new Error('Seule une campagne en attente ou en révision peut être approuvée');
  }

  campaign.adminComment = '';

  if (campaign.type === 'banner') {
    campaign.mediaUrl = `${AD_CDN_BASE_URL}/raw/${path.basename(campaign.rawMediaPath)}`;
    campaign.status = 'active';
    await campaign.save();
  } else {
    // Pre-roll : compression déléguée au worker (voir src/worker.js), la
    // campagne passe par 'processing' le temps du traitement pour ne jamais
    // servir un fichier volumineux non-optimisé à un utilisateur mobile.
    campaign.status = 'processing';
    await campaign.save();
    await enqueueAdCompress({ campaignId: campaign._id, inputPath: campaign.rawMediaPath });
  }

  await recordAudit(req, {
    action: 'campaign.approve',
    targetType: 'Campaign',
    targetId: campaign._id,
    metadata: { title: campaign.title, type: campaign.type },
  });

  res.json(campaign);
});

// PATCH /api/campaigns/:id/reject (admin) — refus définitif, motif officiel
// obligatoire (litige potentiel avec l'annonceur).
const rejectCampaign = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason?.trim()) {
    res.status(400);
    throw new Error('Un motif de refus est requis');
  }

  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }

  campaign.status = 'rejected';
  campaign.rejectionReason = reason;
  campaign.rejectedBy = req.user._id;
  await campaign.save();

  await recordAudit(req, {
    action: 'campaign.reject',
    targetType: 'Campaign',
    targetId: campaign._id,
    reason,
    metadata: { title: campaign.title, advertiserEmail: campaign.advertiserEmail },
  });

  res.json(campaign);
});

// PATCH /api/campaigns/:id/request-revision (admin) — renvoie la campagne à
// l'annonceur avec un commentaire explicatif (relayé hors-plateforme, par
// téléphone/WhatsApp — pas de portail annonceur en V1).
const requestRevision = asyncHandler(async (req, res) => {
  const { comment } = req.body;
  if (!comment?.trim()) {
    res.status(400);
    throw new Error('Un commentaire est requis pour demander une modification');
  }

  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }
  if (campaign.status !== 'pending') {
    res.status(400);
    throw new Error('Seule une campagne en attente peut être renvoyée en révision');
  }

  campaign.status = 'revision_requested';
  campaign.adminComment = comment;
  await campaign.save();

  await recordAudit(req, {
    action: 'campaign.request_revision',
    targetType: 'Campaign',
    targetId: campaign._id,
    reason: comment,
    metadata: { title: campaign.title },
  });

  res.json(campaign);
});

const EDITABLE_FIELDS = [
  'budget',
  'impressionCap',
  'targetCategory',
  'targetRegion',
  'targetConnectionType',
  'placement',
  'startDate',
  'endDate',
];

// PATCH /api/campaigns/:id/edit (admin) — modification directe des termes
// négociés par téléphone (budget, ciblage, format...). Journalise un DIFF
// des champs réellement changés, pas juste "campagne modifiée".
const editCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }

  const changes = {};

  for (const field of EDITABLE_FIELDS) {
    if (req.body[field] === undefined) continue;
    const before = campaign[field]?.valueOf ? campaign[field].valueOf() : campaign[field];
    if (before !== req.body[field]) {
      changes[field] = { from: before, to: req.body[field] };
      campaign[field] = req.body[field];
    }
  }

  // Basculer banner <-> preroll change tout le pipeline média : on vérifie
  // la compatibilité du fichier déjà envoyé plutôt que de casser la
  // diffusion en silence (une image ne devient pas un spot vidéo par magie).
  if (req.body.type && req.body.type !== campaign.type) {
    const mime = campaign.rawMediaMimeType;
    if (mime) {
      const wantsVideo = req.body.type === 'preroll';
      const isVideo = mime.startsWith('video/');
      if (wantsVideo !== isVideo) {
        res.status(400);
        throw new Error(
          `Impossible de basculer vers "${req.body.type}" : le média actuel (${mime}) est incompatible. Demandez un nouveau fichier à l'annonceur.`
        );
      }
    }
    changes.type = { from: campaign.type, to: req.body.type };
    campaign.type = req.body.type;
    // Un changement de format invalide le pipeline déjà exécuté : repasse en
    // révision pour forcer une nouvelle approbation (nouvelle compression si
    // besoin, nouvelle vérification de conformité).
    if (['active', 'processing', 'paused'].includes(campaign.status)) {
      campaign.status = 'pending';
      campaign.mediaUrl = '';
    }
  }

  if (Object.keys(changes).length === 0) {
    return res.json(campaign);
  }

  await campaign.save();

  await recordAudit(req, {
    action: 'campaign.edit',
    targetType: 'Campaign',
    targetId: campaign._id,
    metadata: { title: campaign.title, changes },
  });

  res.json(campaign);
});

// PATCH /api/campaigns/:id/pause (admin) — pause manuelle, toujours réversible
const pauseCampaign = asyncHandler(async (req, res) => {
  const { reason = '' } = req.body;
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }
  if (campaign.status !== 'active') {
    res.status(400);
    throw new Error('Seule une campagne active peut être mise en pause');
  }

  campaign.status = 'paused';
  campaign.pausedReason = 'manual';
  campaign.pausedAt = new Date();
  campaign.pausedBy = req.user._id;
  await campaign.save();

  await recordAudit(req, {
    action: 'campaign.pause',
    targetType: 'Campaign',
    targetId: campaign._id,
    reason,
    metadata: { title: campaign.title, pausedReason: 'manual' },
  });

  res.json(campaign);
});

// PATCH /api/campaigns/:id/resume (admin) — reprise après pause (top-up de
// budget négocié hors-plateforme, ou simple pause manuelle levée).
const resumeCampaign = asyncHandler(async (req, res) => {
  const campaign = await Campaign.findById(req.params.id);
  if (!campaign) {
    res.status(404);
    throw new Error('Campagne introuvable');
  }
  if (campaign.status !== 'paused') {
    res.status(400);
    throw new Error('Seule une campagne en pause peut être reprise');
  }

  const advertiser = await Advertiser.findOne({ email: campaign.advertiserEmail });
  if (advertiser?.tag === 'suspended') {
    res.status(403);
    throw new Error('Impossible de reprendre : cet annonceur est suspendu');
  }

  campaign.status = 'active';
  campaign.pausedReason = null;
  campaign.pausedAt = null;
  campaign.pausedBy = null;
  await campaign.save();

  await recordAudit(req, {
    action: 'campaign.resume',
    targetType: 'Campaign',
    targetId: campaign._id,
    metadata: { title: campaign.title },
  });

  res.json(campaign);
});

// GET /api/campaigns/advertisers (admin) — annuaire agrégé : une ligne par
// adresse email annonceur, avec le volume total généré tous statuts confondus.
const listAdvertisers = asyncHandler(async (req, res) => {
  const stats = await Campaign.aggregate([
    {
      $group: {
        _id: '$advertiserEmail',
        advertiserName: { $last: '$advertiserName' },
        campaignCount: { $sum: 1 },
        activeCount: { $sum: { $cond: [{ $eq: ['$status', 'active'] }, 1, 0] } },
        totalImpressions: { $sum: '$impressions' },
        totalClicks: { $sum: '$clicks' },
        totalBudget: { $sum: '$budget' },
      },
    },
  ]);

  const advertisers = await Advertiser.find().lean();
  const byEmail = new Map(advertisers.map((a) => [a.email, a]));

  const merged = stats.map((s) => ({
    email: s._id,
    name: byEmail.get(s._id)?.name || s.advertiserName,
    phone: byEmail.get(s._id)?.phone || '',
    tag: byEmail.get(s._id)?.tag || 'none',
    advertiserId: byEmail.get(s._id)?._id || null,
    campaignCount: s.campaignCount,
    activeCount: s.activeCount,
    totalImpressions: s.totalImpressions,
    totalClicks: s.totalClicks,
    totalBudget: s.totalBudget,
  }));

  merged.sort((a, b) => b.totalImpressions - a.totalImpressions);
  res.json(merged);
});

module.exports = {
  submitCampaign,
  listCampaigns,
  approveCampaign,
  rejectCampaign,
  requestRevision,
  editCampaign,
  pauseCampaign,
  resumeCampaign,
  listAdvertisers,
};
