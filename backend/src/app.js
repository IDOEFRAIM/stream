const express = require('express');
const cors = require('cors');
const helmet = require('helmet');

const authRoutes = require('./routes/authRoutes');
const videoRoutes = require('./routes/videoRoutes');
const campaignRoutes = require('./routes/campaignRoutes');
const adRoutes = require('./routes/adRoutes');
const producerRoutes = require('./routes/producerRoutes');
const teaserRoutes = require('./routes/teaserRoutes');
const favoriteRoutes = require('./routes/favoriteRoutes');
const userRoutes = require('./routes/userRoutes');
const auditRoutes = require('./routes/auditRoutes');
const adminRoutes = require('./routes/adminRoutes');
const advertiserRoutes = require('./routes/advertiserRoutes');
const analyticsRoutes = require('./routes/analyticsRoutes');
const { MEDIA_ROOT, ADS_ROOT, TEASERS_ROOT, THUMBNAILS_ROOT } = require('./config/paths');
const { bandwidthTracker } = require('./utils/bandwidth');

const app = express();

// Nécessaire pour que `req.ip` reflète l'IP réelle du client (et non celle
// du proxy) une fois déployé derrière un reverse proxy/CDN — pertinent
// maintenant que l'audit log (utils/audit.js) capture l'IP à chaque action
// de modération. Sans effet en connexion directe (dev/Docker Compose local).
app.set('trust proxy', 1);

app.use(
  helmet({
    // Nécessaire pour que le lecteur HLS charge les segments .ts / .m3u8
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// Frontière inter-services : Express n'accepte QUE l'origine exacte du
// frontend Next.js — pas de wildcard, y compris en dev, pour ne jamais
// prendre l'habitude d'un `*` qui survivrait en prod par oubli. Notez que
// le cookie de session httpOnly n'est JAMAIS envoyé ici : il est scellé sur
// l'origine Next.js et le serveur Next échange un Bearer token à la place
// (voir docs/ARCHITECTURE.md, section "Circulation de l'authentification").
if (!process.env.CLIENT_URL) {
  throw new Error('CLIENT_URL doit être défini explicitement (voir .env.example)');
}
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

// Fichiers HLS servis directement en dev. En prod, CDN_BASE_URL pointe
// vers un bucket/CDN et cette route statique n'est plus utilisée.
// `bandwidthTracker` compte les octets réellement envoyés (segments vidéo)
// pour le widget "bande passante consommée" du dashboard analytics.
app.use(
  '/media',
  bandwidthTracker,
  express.static(MEDIA_ROOT, {
    setHeaders: (res, filePath) => {
      if (filePath.endsWith('.m3u8')) {
        res.setHeader('Content-Type', 'application/vnd.apple.mpegurl');
        res.setHeader('Cache-Control', 'no-cache'); // playlist peut changer
      } else if (filePath.endsWith('.ts')) {
        res.setHeader('Content-Type', 'video/mp2t');
        res.setHeader('Cache-Control', 'public, max-age=31536000, immutable'); // segments = immuables
      }
    },
  })
);

// Médias publicitaires (bannières brutes + spots pre-roll compressés)
app.use(
  '/ads-media',
  express.static(ADS_ROOT, {
    setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=86400'),
  })
);

// Extraits verticaux (Reels/teasers) compressés
app.use(
  '/teasers-media',
  express.static(TEASERS_ROOT, {
    setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=86400'),
  })
);

// Miniatures (corrigées/enrichies par l'admin, voir videoController.uploadThumbnail)
app.use(
  '/thumbnails',
  express.static(THUMBNAILS_ROOT, {
    setHeaders: (res) => res.setHeader('Cache-Control', 'public, max-age=3600'), // court : remplaçable à tout moment
  })
);

app.use('/api/auth', authRoutes);
app.use('/api/videos', videoRoutes);
app.use('/api/campaigns', campaignRoutes);
app.use('/api/ads', adRoutes);
app.use('/api/producers', producerRoutes);
app.use('/api/teasers', teaserRoutes);
app.use('/api/favorites', favoriteRoutes);
app.use('/api/users', userRoutes);
app.use('/api/audit-logs', auditRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/advertisers', advertiserRoutes);
app.use('/api/analytics', analyticsRoutes);

app.get('/health', (req, res) => res.json({ status: 'ok' }));

// 404
app.use((req, res) => {
  res.status(404).json({ message: 'Route introuvable' });
});

// Gestionnaire d'erreurs global
app.use((err, req, res, next) => {
  const statusCode = res.statusCode !== 200 ? res.statusCode : 500;
  res.status(statusCode).json({
    message: err.message,
    stack: process.env.NODE_ENV === 'production' ? undefined : err.stack,
  });
});

module.exports = app;
