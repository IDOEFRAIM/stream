require('dotenv').config();
const path = require('path');
const fs = require('fs');
const { Worker } = require('bullmq');

const connectDB = require('./config/db');
const connection = require('./queues/connection');
const { QUEUE_NAME } = require('./queues/mediaQueue');
const { MEDIA_ROOT, ADS_ROOT, TEASERS_ROOT } = require('./config/paths');

const Video = require('./models/Video');
const Campaign = require('./models/Campaign');
const Teaser = require('./models/Teaser');

const { generateHlsRenditions, compressAdSpot, compressTeaserClip, getMediaDuration } = require('./utils/transcode');

const AD_CDN_BASE_URL = process.env.AD_CDN_BASE_URL || 'http://localhost:5000/ads-media';
const TEASER_CDN_BASE_URL = process.env.TEASER_CDN_BASE_URL || 'http://localhost:5000/teasers-media';

// Processeur dispatché par `job.name` — chaque handler fait le travail brut
// et LAISSE REMONTER l'erreur en cas d'échec : c'est BullMQ qui gère les
// tentatives/backoff (voir defaultJobOptions dans mediaQueue.js), pas nous.
// Le statut Mongo 'failed' n'est posé qu'après épuisement des tentatives
// (voir worker.on('failed', ...) plus bas), jamais après un seul essai raté.
async function processJob(job) {
  switch (job.name) {
    case 'transcode-video':
      return handleVideoTranscode(job.data);
    case 'compress-ad':
      return handleAdCompress(job.data);
    case 'compress-teaser':
      return handleTeaserCompress(job.data);
    default:
      throw new Error(`Type de job inconnu : ${job.name}`);
  }
}

async function handleVideoTranscode({ videoId, inputPath }) {
  const video = await Video.findById(videoId);
  if (!video) throw new Error(`Vidéo ${videoId} introuvable`);

  const outputRoot = path.join(MEDIA_ROOT, String(video._id));
  const { masterPlaylistPath, renditions } = await generateHlsRenditions(inputPath, outputRoot);

  video.masterPlaylistPath = masterPlaylistPath;
  video.renditions = renditions;
  video.status = 'ready';
  await video.save();

  fs.unlink(inputPath, () => {}); // ne garde que les segments HLS générés
}

async function handleAdCompress({ campaignId, inputPath }) {
  const campaign = await Campaign.findById(campaignId);
  if (!campaign) throw new Error(`Campagne ${campaignId} introuvable`);

  const outputDir = path.join(ADS_ROOT, 'media', String(campaign._id));
  const [fileName, durationSeconds] = await Promise.all([
    compressAdSpot(inputPath, outputDir),
    getMediaDuration(inputPath),
  ]);

  campaign.mediaUrl = `${AD_CDN_BASE_URL}/media/${campaign._id}/${fileName}`;
  campaign.durationSeconds = durationSeconds;
  campaign.status = 'active';
  await campaign.save();
}

async function handleTeaserCompress({ teaserId, inputPath }) {
  const teaser = await Teaser.findById(teaserId);
  if (!teaser) throw new Error(`Teaser ${teaserId} introuvable`);

  const outputDir = path.join(TEASERS_ROOT, 'media', String(teaser._id));
  const [fileName, durationSeconds] = await Promise.all([
    compressTeaserClip(inputPath, outputDir),
    getMediaDuration(inputPath),
  ]);

  teaser.mediaUrl = `${TEASER_CDN_BASE_URL}/media/${teaser._id}/${fileName}`;
  teaser.durationSeconds = durationSeconds;
  teaser.status = 'ready';
  await teaser.save();
}

// Marque le document en 'failed' uniquement une fois toutes les tentatives
// épuisées — sinon un job qui va réussir à la 2e tentative afficherait à
// tort "failed" aux utilisateurs pendant quelques secondes.
async function markFailed(job, err) {
  const attemptsLimit = job.opts.attempts || 1;
  if (job.attemptsMade < attemptsLimit) return;

  console.error(`Job ${job.name} (${job.id}) définitivement échoué :`, err.message);

  try {
    if (job.name === 'transcode-video') {
      await Video.findByIdAndUpdate(job.data.videoId, { status: 'failed' });
    } else if (job.name === 'compress-ad') {
      await Campaign.findByIdAndUpdate(job.data.campaignId, {
        status: 'rejected',
        rejectionReason: 'Échec du traitement du spot vidéo',
      });
    } else if (job.name === 'compress-teaser') {
      await Teaser.findByIdAndUpdate(job.data.teaserId, { status: 'failed' });
    }
  } catch (updateErr) {
    console.error('Impossible de marquer le document en échec :', updateErr.message);
  }
}

async function start() {
  await connectDB();

  // `concurrency` plafonne le nombre de ffmpeg simultanés sur cette
  // instance de worker — le vrai levier anti-surcharge : indépendant du
  // nombre de requêtes HTTP reçues par l'API, réglable sans redéployer l'API.
  const concurrency = Number(process.env.WORKER_CONCURRENCY) || 2;

  const worker = new Worker(QUEUE_NAME, processJob, { connection, concurrency });

  worker.on('completed', (job) => console.log(`✓ ${job.name} (${job.id}) terminé`));
  worker.on('failed', (job, err) => {
    console.error(`✗ ${job.name} (${job.id}) tentative ${job.attemptsMade} échouée :`, err.message);
    markFailed(job, err);
  });

  console.log(`Worker démarré (concurrency=${concurrency}), en écoute sur "${QUEUE_NAME}"`);

  const shutdown = async () => {
    console.log('Arrêt du worker, attente de fin des jobs en cours...');
    await worker.close();
    process.exit(0);
  };
  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start();
