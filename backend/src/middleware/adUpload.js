const multer = require('multer');
const path = require('path');
const fs = require('fs');

const RAW_AD_DIR = path.join(process.env.LOCAL_STORAGE_PATH || './storage', 'ads', 'raw');
fs.mkdirSync(RAW_AD_DIR, { recursive: true });

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_MIME = ['video/mp4', 'video/quicktime', 'video/webm'];

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, RAW_AD_DIR),
  filename: (req, file, cb) => {
    const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
    cb(null, `${unique}${path.extname(file.originalname)}`);
  },
});

// IMPORTANT : côté client, le champ `type` (banner|preroll) doit être ajouté
// au FormData AVANT le champ `media` — multer traite les parts multipart
// dans l'ordre du flux, donc req.body.type n'est fiable ici que si le champ
// texte a été envoyé avant le fichier.
const adUpload = multer({
  storage,
  limits: { fileSize: 80 * 1024 * 1024 }, // 80 Mo : large pour un spot de 15s, généreux pour une image
  fileFilter: (req, file, cb) => {
    const wantsVideo = req.body.type === 'preroll';
    const allowed = wantsVideo ? ALLOWED_VIDEO_MIME : ALLOWED_IMAGE_MIME;
    if (!allowed.includes(file.mimetype)) {
      return cb(new Error(wantsVideo ? 'Le spot doit être une vidéo mp4/webm/mov' : 'La bannière doit être une image jpg/png/webp'));
    }
    cb(null, true);
  },
});

module.exports = adUpload;
