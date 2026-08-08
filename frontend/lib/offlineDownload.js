'use client';

// Téléchargement "hors-ligne" via la Cache Storage API, remplie par la page
// puis relue en transparence par le Service Worker (public/sw.js) quand le
// réseau est coupé. Pas de reconstruction manuelle du flux HLS : hls.js
// continue de fonctionner normalement, ses requêtes sont juste interceptées
// et servies depuis le cache — aucune modification de VideoPlayer requise.
//
// Sécurité : c'est un stockage sandboxé par origine (le navigateur empêche
// tout autre site/app d'y accéder), PAS un chiffrement applicatif — voir la
// note d'architecture jointe à la livraison de cette fonctionnalité.
const CACHE_PREFIX = 'streamwa-download-';
const META_CACHE = `${CACHE_PREFIX}meta`;

function cacheNameFor(videoId) {
  return `${CACHE_PREFIX}${videoId}`;
}

function metaKeyFor(videoId) {
  return `/__meta__/${videoId}`;
}

function isSupported() {
  return typeof window !== 'undefined' && 'caches' in window;
}

async function resolveSegmentUrls(renditionUrl) {
  const res = await fetch(renditionUrl);
  if (!res.ok) throw new Error('Playlist introuvable');
  const text = await res.text();
  const base = renditionUrl.slice(0, renditionUrl.lastIndexOf('/') + 1);
  const segmentUrls = text
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line && !line.startsWith('#'))
    .map((line) => base + line);
  return segmentUrls;
}

// Télécharge la rendition la plus légère disponible (360p en priorité, la
// même que le mode Économie de données) — inutile de proposer une meilleure
// qualité pour un usage "hors-ligne, sans data" par définition.
export async function downloadVideoForOffline(video, onProgress) {
  if (!isSupported()) throw new Error('Téléchargement non supporté sur ce navigateur');

  const rendition = video.renditions.find((r) => r.label === '360p') || video.renditions[0];
  if (!rendition) throw new Error('Aucune qualité disponible pour ce contenu');

  const segmentUrls = await resolveSegmentUrls(rendition.url);
  const urlsToCache = [
    video.hlsUrl,
    rendition.url,
    ...segmentUrls,
    ...(video.thumbnailUrl ? [video.thumbnailUrl] : []),
  ];

  const cache = await caches.open(cacheNameFor(video.id));
  let done = 0;
  for (const url of urlsToCache) {
    try {
      const res = await fetch(url);
      if (res.ok) await cache.put(url, res);
    } catch {
      // Un segment manquant ne doit pas interrompre tout le téléchargement ;
      // au pire la lecture hors-ligne bufferisera un court instant à cet endroit.
    }
    done += 1;
    onProgress?.(Math.round((done / urlsToCache.length) * 100));
  }

  const metaCache = await caches.open(META_CACHE);
  const meta = {
    id: video.id,
    title: video.title,
    thumbnailUrl: video.thumbnailUrl,
    category: video.category,
    quality: rendition.label,
    downloadedAt: Date.now(),
  };
  await metaCache.put(metaKeyFor(video.id), new Response(JSON.stringify(meta)));
}

export async function isVideoDownloaded(videoId) {
  if (!isSupported()) return false;
  if (!(await caches.has(META_CACHE))) return false;
  const metaCache = await caches.open(META_CACHE);
  return Boolean(await metaCache.match(metaKeyFor(videoId)));
}

export async function listDownloadedVideos() {
  if (!isSupported() || !(await caches.has(META_CACHE))) return [];
  const metaCache = await caches.open(META_CACHE);
  const requests = await metaCache.keys();
  const items = await Promise.all(requests.map((req) => metaCache.match(req).then((res) => res.json())));
  return items.sort((a, b) => b.downloadedAt - a.downloadedAt);
}

export async function removeDownloadedVideo(videoId) {
  if (!isSupported()) return;
  await caches.delete(cacheNameFor(videoId));
  const metaCache = await caches.open(META_CACHE);
  await metaCache.delete(metaKeyFor(videoId));
}

export function registerServiceWorker() {
  if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
    navigator.serviceWorker.register('/sw.js').catch(() => {});
  }
}
