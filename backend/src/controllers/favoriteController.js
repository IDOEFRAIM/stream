const asyncHandler = require('express-async-handler');
const Favorite = require('../models/Favorite');

// GET /api/favorites (auth) — "Ma Liste"
const listFavorites = asyncHandler(async (req, res) => {
  const favorites = await Favorite.find({ user: req.user._id })
    .populate('video', 'title thumbnailUrl category durationSeconds')
    .sort({ createdAt: -1 });

  res.json(favorites.filter((f) => f.video).map((f) => f.video));
});

// POST /api/favorites/:videoId (auth) — idempotent : ne duplique pas si déjà en favori
const addFavorite = asyncHandler(async (req, res) => {
  await Favorite.updateOne(
    { user: req.user._id, video: req.params.videoId },
    { $setOnInsert: { user: req.user._id, video: req.params.videoId } },
    { upsert: true }
  );
  res.status(204).end();
});

// DELETE /api/favorites/:videoId (auth)
const removeFavorite = asyncHandler(async (req, res) => {
  await Favorite.deleteOne({ user: req.user._id, video: req.params.videoId });
  res.status(204).end();
});

module.exports = { listFavorites, addFavorite, removeFavorite };
