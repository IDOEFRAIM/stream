const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { THUMBNAILS_ROOT } = require('../config/paths');

fs.mkdirSync(THUMBNAILS_ROOT, { recursive: true });

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, THUMBNAILS_ROOT),
  // Nommée par videoId : la nouvelle miniature remplace directement
  // l'ancienne sur le disque, pas d'accumulation de fichiers orphelins.
  filename: (req, file, cb) => cb(null, `${req.params.id}${path.extname(file.originalname)}`),
});

const thumbnailUpload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 Mo, largement suffisant pour une vignette
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_IMAGE_MIME.includes(file.mimetype)) {
      return cb(new Error('La miniature doit être une image jpg/png/webp'));
    }
    cb(null, true);
  },
});

module.exports = thumbnailUpload;
