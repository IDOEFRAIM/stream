const asyncHandler = require('express-async-handler');
const Teaser = require('../models/Teaser');
const Video = require('../models/Video');
const { enqueueTeaserCompress } = require('../queues/mediaQueue');

// POST /api/teasers (admin) — associe un extrait vertical à une vidéo existante
const createTeaser = asyncHandler(async (req, res) => {
  if (!req.file) {
    res.status(400);
    throw new Error('Un fichier vidéo est requis');
  }

  const { videoId } = req.body;
  const video = await Video.findById(videoId);
  if (!video) {
    res.status(404);
    throw new Error('Vidéo parente introuvable');
  }

  const teaser = await Teaser.create({
    video: video._id,
    thumbnailUrl: video.thumbnailUrl,
    status: 'processing',
    uploadedBy: req.user._id,
  });

  // Compression déléguée au worker (voir src/worker.js) — l'API ne fait
  // qu'empiler le job et répond tout de suite.
  await enqueueTeaserCompress({ teaserId: teaser._id, inputPath: req.file.path });

  res.status(202).json({ id: teaser._id, status: teaser.status });
});

// GET /api/teasers?limit= — flux public pour le composant Reels, mélangé
// aléatoirement à chaque appel pour varier la découverte.
const listTeasers = asyncHandler(async (req, res) => {
  const limit = Math.min(Number(req.query.limit) || 20, 50);

  const teasers = await Teaser.aggregate([
    { $match: { status: 'ready', active: true } },
    { $sample: { size: limit } },
    {
      $lookup: { from: 'videos', localField: 'video', foreignField: '_id', as: 'video' },
    },
    { $unwind: '$video' },
    // Un teaser dont la vidéo parente a été suspendue (ou n'est plus prête)
    // ne doit jamais apparaître : le tap "Film complet" mènerait à une 404.
    { $match: { 'video.status': 'ready', 'video.moderation.suspended': { $ne: true } } },
    {
      $project: {
        mediaUrl: 1,
        thumbnailUrl: 1,
        durationSeconds: 1,
        'video._id': 1,
        'video.title': 1,
        'video.category': 1,
        'video.description': 1,
      },
    },
  ]);

  res.json(teasers);
});

module.exports = { createTeaser, listTeasers };
