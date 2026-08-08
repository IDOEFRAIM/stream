const connection = require('../queues/connection');

function todayKey() {
  return `bandwidth:${new Date().toISOString().slice(0, 10)}`;
}

// Compteur journalier dans Redis (déjà utilisé par BullMQ, pas de nouvelle
// connexion) : survit aux redémarrages de l'API, contrairement à un simple
// compteur en mémoire process. Expire après 2 jours — journal opérationnel
// de court terme, pas un historique métier à conserver indéfiniment.
function bandwidthTracker(req, res, next) {
  res.on('finish', () => {
    const length = Number(res.getHeader('content-length'));
    if (!length || res.statusCode >= 400) return;
    const key = todayKey();
    connection.incrby(key, length).catch(() => {});
    connection.expire(key, 60 * 60 * 24 * 2).catch(() => {});
  });
  next();
}

async function getTodayBandwidthBytes() {
  const value = await connection.get(todayKey());
  return Number(value) || 0;
}

module.exports = { bandwidthTracker, getTodayBandwidthBytes };
