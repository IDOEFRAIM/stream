const express = require('express');
const {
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
} = require('../controllers/videoController');
const { protect, adminOnly } = require('../middleware/auth');
const upload = require('../middleware/upload');
const thumbnailUpload = require('../middleware/thumbnailUpload');

const router = express.Router();

// IMPORTANT : les routes littérales ('/admin/all') doivent être déclarées
// AVANT '/:id', sinon Express interprète "admin" comme une valeur de :id.
router.get('/admin/all', protect, adminOnly, listVideosAdmin);
router.patch('/:id/moderation', protect, adminOnly, setVideoModeration);
router.patch('/:id/metadata', protect, adminOnly, editMetadata);
router.post('/:id/thumbnail', protect, adminOnly, thumbnailUpload.single('thumbnail'), uploadThumbnail);

// Public : catalogue et lecture (le contenu peut être consultable sans compte)
router.get('/', listVideos);
router.get('/:id', getVideo);
router.get('/:id/status', getVideoStatus);
router.post('/:id/view', registerView);
router.post('/:id/share', registerShare);

// Admin uniquement : upload + transcodage
router.post('/', protect, adminOnly, upload.single('video'), uploadVideo);

module.exports = router;
