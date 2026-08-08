const multer = require('multer');
const path = require('path');
const fs = require('fs');

const RAW_TEASER_DIR = path.join(process.env.LOCAL_STORAGE_PATH || './storage', 'teasers', 'raw');
fs.mkdirSync(RAW_TEASER_DIR, { recursive: true });

const ALLOWED_VIDEO_MIME = ['video/mp4', 'video/quicktime', 'video/webm'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RAW_TEASER_DIR),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const teaserUpload = multer({
  storage,
  limits: { fileSize: 100 * 1024 * 1024 }, // 100 Mo, généreux pour 30s de source non compressée
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_VIDEO_MIME.includes(file.mimetype)) {
      return cb(new Error('Le teaser doit être une vidéo mp4/webm/mov'));
    }
    cb(null, true);
  },
});

module.exports = teaserUpload;
