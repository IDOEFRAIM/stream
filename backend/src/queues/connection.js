const IORedis = require('ioredis');

// `maxRetriesPerRequest: null` est requis par BullMQ (sinon ioredis abandonne
// les commandes bloquantes utilisées par les workers avant la reconnexion).
const connection = new IORedis(process.env.REDIS_URL || 'redis://localhost:6379', {
  maxRetriesPerRequest: null,
});

module.exports = connection;
