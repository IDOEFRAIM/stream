const multer = require('multer');
const path = require('path');
const fs = require('fs');

const RAW_UPLOAD_DIR = path.join(process.env.LOCAL_STORAGE_PATH || './storage', 'raw');
fs.mkdirSync(RAW_UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RAW_UPLOAD_DIR),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

const ALLOWED_MIME = ['video/mp4', 'video/quicktime', 'video/x-matroska', 'video/webm'];

const upload = multer({
  storage,
  limits: { fileSize: 2 * 1024 * 1024 * 1024 }, // 2 Go max
  fileFilter: (req, file, cb) => {
    if (!ALLOWED_MIME.includes(file.mimetype)) {
      return cb(new Error('Format vidéo non supporté'));
    }
    cb(null, true);
  },
});

module.exports = upload;
