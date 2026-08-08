const fs = require('fs');
const mongoose = require('mongoose');
const asyncHandler = require('express-async-handler');
const connection = require('../queues/connection');
const { getQueueHealth } = require('../queues/mediaQueue');
const { STORAGE_ROOT } = require('../config/paths');

const MONGO_STATES = ['disconnected', 'connected', 'connecting', 'disconnecting'];

function getDiskUsage() {
  try {
    // POSIX uniquement (conteneurs Linux en prod) — indisponible sur un
    // Windows natif, on dégrade proprement plutôt que de planter la route.
    const stats = fs.statfsSync(STORAGE_ROOT);
    const totalBytes = stats.blocks * stats.bsize;
    const freeBytes = stats.bavail * stats.bsize;
    return {
      totalBytes,
      freeBytes,
      usedBytes: totalBytes - freeBytes,
      usedPercent: Math.round(((totalBytes - freeBytes) / totalBytes) * 100),
    };
  } catch {
    return null;
  }
}

async function getRedisHealth() {
  const start = Date.now();
  try {
    await connection.ping();
    return { connected: true, latencyMs: Date.now() - start };
  } catch {
    return { connected: false, latencyMs: null };
  }
}

// GET /api/admin/health (admin) — vue d'ensemble consommée par le widget de
// supervision du Command Center. Chaque sous-système est vérifié en direct
// à l'appel, pas mis en cache : c'est un outil de diagnostic, la fraîcheur
// prime sur la performance ici.
const getSystemHealth = asyncHandler(async (req, res) => {
  const [redis, queue] = await Promise.all([getRedisHealth(), getQueueHealth()]);

  res.json({
    mongo: {
      connected: mongoose.connection.readyState === 1,
      state: MONGO_STATES[mongoose.connection.readyState] || 'unknown',
    },
    redis,
    queue,
    disk: getDiskUsage(),
    timestamp: new Date().toISOString(),
  });
});

module.exports = { getSystemHealth };
