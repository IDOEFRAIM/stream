const asyncHandler = require('express-async-handler');
const Video = require('../models/Video');
const { enqueueVideoTranscode } = require('../queues/mediaQueue');
const { recordAudit } = require('../utils/audit');

const THUMBNAIL_CDN_BASE_URL = process.env.THUMBNAIL_CDN_BASE_URL || 'http://localhost:5000/thumbnails';

// GET /api/videos?category=&search=&page=&limit=
// Public : exclut systématiquement les vidéos suspendues, même si le
// transcodage est 'ready' — la modération prime sur le pipeline technique.
const listVideos = asyncHandler(async (req, res) => {
  const { category, search, page = 1, limit = 20 } = req.query;

  const filter = { status: 'ready', 'moderation.suspended': { $ne: true } };
  if (category) filter.category = category;
  if (search) filter.$text = { $search: search };

  const skip = (Number(page) - 1) * Number(limit);

  const [videos, total] = await Promise.all([
    Video.find(filter)
      .select('title description thumbnailUrl category durationSeconds views createdAt')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(Number(limit)),
    Video.countDocuments(filter),
  ]);

  res.json({ videos, total, page: Number(page), pages: Math.ceil(total / limit) });
});

// GET /api/videos/:id
// Renvoie les métadonnées + l'URL de la playlist HLS maîtresse (servie par le CDN)
const getVideo = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video || video.status !== 'ready' || video.moderation?.suspended) {
    res.status(404);
    throw new Error('Vidéo introuvable');
  }

  const cdnBase = process.env.CDN_BASE_URL || 'http://localhost:5000/media';

  res.json({
    id: video._id,
    title: video.title,
    description: video.description,
    category: video.category,
    durationSeconds: video.durationSeconds,
    thumbnailUrl: video.thumbnailUrl,
    views: video.views,
    createdAt: video.createdAt,
    hlsUrl: `${cdnBase}/${video._id}/${video.masterPlaylistPath}`,
    renditions: video.renditions.map((r) => ({
      label: r.label,
      bitrateKbps: r.bitrateKbps,
      url: `${cdnBase}/${video._id}/${r.playlistPath}`,
    })),
  });
});

// POST /api/videos/:id/view — incrémente le compteur de vues (appelé au démarrage lecture)
const registerView = asyncHandler(async (req, res) => {
  await Video.findByIdAndUpdate(req.params.id, { $inc: { views: 1 } });
  res.status(204).end();
});

// POST /api/videos/:id/share — incrémente le compteur de partages (bouton WhatsApp)
const registerShare = asyncHandler(async (req, res) => {
  await Video.findByIdAndUpdate(req.params.id, { $inc: { shares: 1 } });
  res.status(204).end();
});

// POST /api/videos (admin) — upload + déclenche le transcodage HLS
const uploadVideo = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Aucun fichier vidéo reçu');
  }

  const { title, description = '', category = 'autre', tags = '' } = req.body;
  if (!title) {
    res.status(400);
    throw new Error('Le titre est requis');
  }

  const video = await Video.create({
    title,
    description,
    category,
    tags: tags ? tags.split(',').map((t) => t.trim()) : [],
    status: 'processing',
    uploadedBy: req.user._id,
  });

  // Le transcodage est délégué au worker dédié (voir src/worker.js) via
  // Redis/BullMQ : l'API répond immédiatement, ne bloque jamais sur du
  // ffmpeg, et le job survit même si ce process API redémarre entre-temps.
  await enqueueVideoTranscode({ videoId: video._id, inputPath: req.file.path });

  res.status(202).json({
    id: video._id,
    status: video.status,
    message: 'Vidéo reçue, transcodage en file d\'attente',
  });
});

// GET /api/videos/:id/status (admin/polling front pendant le transcodage)
const getVideoStatus = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id).select('status title');
  if (!video) {
    res.status(404);
    throw new Error('Vidéo introuvable');
  }
  res.json({ id: video._id, status: video.status, title: video.title });
});

// GET /api/videos/admin/all (admin) — TOUS les statuts, y compris suspendues/
// en échec : c'est la vue "table de contenu" que le catalogue public ne peut
// pas offrir (lui ne montre jamais que le sous-ensemble publiable).
const listVideosAdmin = asyncHandler(async (req, res) => {
  const videos = await Video.find()
    .select('title category status moderation views createdAt uploadedBy')
    .sort({ createdAt: -1 })
    .limit(200);
  res.json(videos);
});

const MODERATION_CATEGORIES = ['copyright', 'inadequation_culturelle_legale', 'qualite_technique'];

// PATCH /api/videos/:id/moderation (admin) — suspend ou réactive une vidéo
// en un clic, avec motif catégorisé (litige de droits d'auteur, contenu
// inadéquat, qualité technique) — effet immédiat : listVideos/getVideo
// l'excluent aussitôt.
const setVideoModeration = asyncHandler(async (req, res) => {
  const { suspended, category = null, reason = '' } = req.body;
  const video = await Video.findById(req.params.id);

  if (!video) {
    res.status(404);
    throw new Error('Vidéo introuvable');
  }
  if (suspended && category && !MODERATION_CATEGORIES.includes(category)) {
    res.status(400);
    throw new Error('Catégorie de motif invalide');
  }

  video.moderation = {
    suspended: Boolean(suspended),
    category: suspended ? category : null,
    reason: suspended ? reason : '',
    suspendedAt: suspended ? new Date() : null,
    suspendedBy: suspended ? req.user._id : null,
  };
  await video.save();

  await recordAudit(req, {
    action: suspended ? 'video.suspend' : 'video.reactivate',
    targetType: 'Video',
    targetId: video._id,
    reason,
    metadata: { title: video.title, category },
  });

  res.json({ id: video._id, moderation: video.moderation });
});

const EDITABLE_METADATA_FIELDS = ['title', 'description', 'category'];

// PATCH /api/videos/:id/metadata (admin) — corrige/enrichit les métadonnées
// soumises par un producteur avant publication officielle (titre, synopsis,
// catégorie). Journalise un diff, comme campaignController.editCampaign.
const editMetadata = asyncHandler(async (req, res) => {
  const video = await Video.findById(req.params.id);
  if (!video) {
    res.status(404);
    throw new Error('Vidéo introuvable');
  }

  const changes = {};
  for (const field of EDITABLE_METADATA_FIELDS) {
    if (req.body[field] === undefined) continue;
    if (video[field] !== req.body[field]) {
      changes[field] = { from: video[field], to: req.body[field] };
      video[field] = req.body[field];
    }
  }

  if (Object.keys(changes).length === 0) {
    return res.json(video);
  }

  await video.save();

  await recordAudit(req, {
    action: 'video.edit_metadata',
    targetType: 'Video',
    targetId: video._id,
    metadata: { changes },
  });

  res.json(video);
});

// POST /api/videos/:id/thumbnail (admin, multipart) — remplace la miniature
const uploadThumbnail = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Aucune image reçue');
  }

  const video = await Video.findById(req.params.id);
  if (!video) {
    res.status(404);
    throw new Error('Vidéo introuvable');
  }

  const previousThumbnailUrl = video.thumbnailUrl;
  // Cache-buster : le nom de fichier est stable (videoId + extension), sans
  // paramètre le navigateur/CDN servirait l'ancienne image en cache.
  video.thumbnailUrl = `${THUMBNAIL_CDN_BASE_URL}/${req.file.filename}?v=${Date.now()}`;
  await video.save();

  await recordAudit(req, {
    action: 'video.edit_metadata',
    targetType: 'Video',
    targetId: video._id,
    metadata: { field: 'thumbnailUrl', from: previousThumbnailUrl, to: video.thumbnailUrl },
  });

  res.json({ id: video._id, thumbnailUrl: video.thumbnailUrl });
});

module.exports = {
  listVideos,
  getVideo,
  registerView,
  registerShare,
  uploadVideo,
  getVideoStatus,
  listVideosAdmin,
  setVideoModeration,
  editMetadata,
  uploadThumbnail,
};
