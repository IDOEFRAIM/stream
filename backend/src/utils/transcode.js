const path = require('path');
const fs = require('fs');
const ffmpeg = require('fluent-ffmpeg');

// Renditions ciblées pour la V1. 360p en priorité car c'est le palier
// "économie de données" utilisé par le front (voir DataSaverToggle).
const RENDITION_PRESETS = [
  { label: '360p', height: 360, videoBitrate: '600k', audioBitrate: '64k' },
  { label: '480p', height: 480, videoBitrate: '1200k', audioBitrate: '96k' },
  { label: '720p', height: 720, videoBitrate: '2500k', audioBitrate: '128k' },
];

const HLS_SEGMENT_SECONDS = 6; // segments courts = récupération plus rapide après coupure réseau

function transcodeToRendition(inputPath, outputDir, preset) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(outputDir, { recursive: true });
    const playlistPath = path.join(outputDir, 'index.m3u8');

    ffmpeg(inputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .size(`?x${preset.height}`)
      .videoBitrate(preset.videoBitrate)
      .audioBitrate(preset.audioBitrate)
      .addOptions([
        '-preset veryfast',
        '-sc_threshold 0',
        `-g 48`,
        `-hls_time ${HLS_SEGMENT_SECONDS}`,
        '-hls_playlist_type vod',
        '-hls_flags independent_segments',
        `-hls_segment_filename ${path.join(outputDir, 'segment_%03d.ts')}`,
      ])
      .output(playlistPath)
      .on('end', () => resolve(playlistPath))
      .on('error', reject)
      .run();
  });
}

function writeMasterPlaylist(outputDir, renditions) {
  const lines = ['#EXTM3U', '#EXT-X-VERSION:3'];
  for (const r of renditions) {
    const bandwidth = r.bitrateKbps * 1000;
    lines.push(`#EXT-X-STREAM-INF:BANDWIDTH=${bandwidth},RESOLUTION=${r.resolution}`);
    lines.push(`${r.label}/index.m3u8`);
  }
  const masterPath = path.join(outputDir, 'master.m3u8');
  fs.writeFileSync(masterPath, lines.join('\n'));
  return masterPath;
}

/**
 * Transcode une vidéo source en plusieurs renditions HLS + playlist maître.
 * outputRoot: dossier racine pour CE média, ex: storage/media/<videoId>/
 */
async function generateHlsRenditions(inputPath, outputRoot) {
  const results = [];

  for (const preset of RENDITION_PRESETS) {
    const renditionDir = path.join(outputRoot, preset.label);
    await transcodeToRendition(inputPath, renditionDir, preset);
    results.push({
      label: preset.label,
      bitrateKbps: parseInt(preset.videoBitrate, 10),
      resolution: `${Math.round((preset.height * 16) / 9)}x${preset.height}`,
      playlistPath: `${preset.label}/index.m3u8`,
    });
  }

  writeMasterPlaylist(outputRoot, results);

  return {
    masterPlaylistPath: 'master.m3u8',
    renditions: results.map(({ label, bitrateKbps, playlistPath }) => ({
      label,
      bitrateKbps,
      playlistPath,
    })),
  };
}

// Clips courts (spots pub 5-15s, teasers 15-30s) : un seul MP4 compressé
// suffit, pas besoin d'un pipeline HLS multi-rendition pour un contenu aussi
// bref — ABR n'apporte rien ici, mais plafonner résolution/bitrate reste
// essentiel vu la cible data-sensitive.
function compressShortClip(inputPath, outputDir, { height, videoBitrate, audioBitrate, orientation = 'landscape' }) {
  return new Promise((resolve, reject) => {
    fs.mkdirSync(outputDir, { recursive: true });
    const outputPath = path.join(outputDir, 'clip.mp4');
    // Portrait (teasers façon Reels) : on plafonne la LARGEUR et laisse la
    // hauteur s'ajuster, l'inverse du cas landscape classique.
    const sizeExpr = orientation === 'portrait' ? `${height}x?` : `?x${height}`;

    ffmpeg(inputPath)
      .videoCodec('libx264')
      .audioCodec('aac')
      .size(sizeExpr)
      .videoBitrate(videoBitrate)
      .audioBitrate(audioBitrate)
      .addOptions([
        '-preset veryfast',
        '-movflags +faststart', // moov atom en tête : lecture immédiate par range-request, pas d'attente du téléchargement complet
      ])
      .output(outputPath)
      .on('end', () => resolve('clip.mp4'))
      .on('error', reject)
      .run();
  });
}

function compressAdSpot(inputPath, outputDir) {
  return compressShortClip(inputPath, outputDir, { height: 480, videoBitrate: '700k', audioBitrate: '96k' });
}

function compressTeaserClip(inputPath, outputDir) {
  return compressShortClip(inputPath, outputDir, {
    height: 480,
    videoBitrate: '600k',
    audioBitrate: '96k',
    orientation: 'portrait',
  });
}

function getMediaDuration(inputPath) {
  return new Promise((resolve, reject) => {
    ffmpeg.ffprobe(inputPath, (err, metadata) => {
      if (err) return reject(err);
      resolve(Math.round(metadata.format.duration || 0));
    });
  });
}

module.exports = {
  generateHlsRenditions,
  RENDITION_PRESETS,
  compressAdSpot,
  compressTeaserClip,
  getMediaDuration,
};
