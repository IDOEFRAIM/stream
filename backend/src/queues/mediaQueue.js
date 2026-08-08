const { Queue } = require('bullmq');
const connection = require('./connection');

// Une seule file pour tous les traitements média (vidéo, pub, teaser) :
// plus simple à superviser qu'une file par type de contenu, tout en gardant
// la distinction via `job.name` — le worker dispatche dessus.
const QUEUE_NAME = 'media-processing';

const mediaQueue = new Queue(QUEUE_NAME, {
  connection,
  defaultJobOptions: {
    attempts: 3,
    backoff: { type: 'exponential', delay: 15000 }, // 15s, 30s, 60s — laisse le temps à un pic de charge de retomber
    removeOnComplete: { count: 200 }, // garde un historique borné, pas de croissance infinie de Redis
    removeOnFail: { count: 500 },
  },
});

// --- Producteurs de jobs, appelés depuis les controllers HTTP ---
// Chaque fonction ne fait qu'empiler le job : le controller répond au client
// immédiatement après, sans jamais attendre la fin du traitement.

function enqueueVideoTranscode({ videoId, inputPath }) {
  return mediaQueue.add('transcode-video', { videoId, inputPath });
}

function enqueueAdCompress({ campaignId, inputPath }) {
  return mediaQueue.add('compress-ad', { campaignId, inputPath });
}

function enqueueTeaserCompress({ teaserId, inputPath }) {
  return mediaQueue.add('compress-teaser', { teaserId, inputPath });
}

// Consommé par le widget de supervision système (adminHealthController) :
// une file qui accumule des jobs 'waiting'/'active' anormalement est le
// signal le plus direct qu'un worker est en souffrance ou arrêté.
function getQueueHealth() {
  return mediaQueue.getJobCounts('waiting', 'active', 'completed', 'failed', 'delayed');
}

module.exports = {
  QUEUE_NAME,
  mediaQueue,
  enqueueVideoTranscode,
  enqueueAdCompress,
  enqueueTeaserCompress,
  getQueueHealth,
};
