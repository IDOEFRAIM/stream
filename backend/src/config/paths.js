const path = require('path');

// Racines de stockage partagées entre l'API (écriture des uploads bruts,
// lecture pour servir les fichiers statiques) et le worker (écriture des
// fichiers transcodés) — les deux processus doivent voir le même disque
// (volume Docker partagé en conteneurisé, voir docker-compose.yml).
const STORAGE_ROOT = process.env.LOCAL_STORAGE_PATH || './storage';

const MEDIA_ROOT = path.join(STORAGE_ROOT, 'media');
const ADS_ROOT = path.join(STORAGE_ROOT, 'ads');
const TEASERS_ROOT = path.join(STORAGE_ROOT, 'teasers');
const THUMBNAILS_ROOT = path.join(STORAGE_ROOT, 'thumbnails');

module.exports = { STORAGE_ROOT, MEDIA_ROOT, ADS_ROOT, TEASERS_ROOT, THUMBNAILS_ROOT };
