import 'server-only';

// Ne JAMAIS préfixer par NEXT_PUBLIC_ : cette URL n'a besoin d'être connue
// que du serveur Next.js, qui est le seul à parler à l'API Express.
const API_URL = process.env.API_URL || 'http://localhost:5000/api';

class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.status = status;
  }
}

async function apiFetch(path, { token, next, cache, ...init } = {}) {
  const res = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
    // `cache` et `next.revalidate` sont mutuellement exclusifs pour fetch() :
    // seul l'appelant qui passe explicitement `cache` (ex: 'no-store') le
    // déclare ; sinon on retombe sur la revalidation périodique par défaut.
    ...(cache ? { cache } : { next: next ?? { revalidate: 60 } }),
  });

  const isJson = res.headers.get('content-type')?.includes('application/json');
  const data = isJson ? await res.json() : null;

  if (!res.ok) {
    throw new ApiError(data?.message || 'Erreur API', res.status);
  }
  return data;
}

// --- Catalogue (public, mis en cache + revalidé) ---
export function getVideos({ category, search, page = 1, limit = 24 } = {}) {
  const qs = new URLSearchParams({ page, limit, ...(category && { category }), ...(search && { search }) });
  return apiFetch(`/videos?${qs}`, { next: { revalidate: 60, tags: ['videos'] } });
}

export function getVideo(id) {
  return apiFetch(`/videos/${id}`, { next: { revalidate: 60, tags: [`video-${id}`] } });
}

export function getVideoStatus(id, token) {
  return apiFetch(`/videos/${id}/status`, { token, cache: 'no-store' });
}

export function registerView(id) {
  return apiFetch(`/videos/${id}/view`, { method: 'POST', cache: 'no-store' });
}

export function registerShare(id) {
  return apiFetch(`/videos/${id}/share`, { method: 'POST', cache: 'no-store' });
}

// --- Auth (jamais mis en cache) ---
export function loginRequest(email, password) {
  return apiFetch('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
    cache: 'no-store',
  });
}

export function registerRequest(name, email, password) {
  return apiFetch('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
    cache: 'no-store',
  });
}

export function getMe(token) {
  return apiFetch('/auth/me', { token, cache: 'no-store' });
}

// --- Régie publicitaire ---

// La région n'est PAS déclarée par le client : elle est résolue côté Express
// depuis l'IP réelle (voir utils/geo.js), relayée via `clientIp` ci-dessous —
// un client pourrait sinon se déclarer dans n'importe quelle région pour
// débloquer des campagnes qui ne le ciblent pas. `connectionType` reste
// déclaratif (info technique locale au navigateur, sans valeur à falsifier).
//
// Renvoie null si aucune campagne active ne correspond (réponse 204 de l'API)
export function serveAd({ type, placement, category = '', connectionType = '', clientIp = null }) {
  const qs = new URLSearchParams({
    type,
    placement,
    ...(category && { category }),
    ...(connectionType && { connectionType }),
  });
  return apiFetch(`/ads/serve?${qs}`, {
    cache: 'no-store',
    headers: clientIp ? { 'X-Forwarded-For': clientIp } : {},
  });
}

export function trackAdEvent(campaignId, { type, videoId, placement, clientIp = null }) {
  return apiFetch(`/ads/${campaignId}/track`, {
    method: 'POST',
    body: JSON.stringify({ type, videoId, placement }),
    cache: 'no-store',
    headers: clientIp ? { 'X-Forwarded-For': clientIp } : {},
  });
}

export function listCampaigns(token, status) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch(`/campaigns${qs}`, { token, cache: 'no-store' });
}

export function approveCampaign(id, token) {
  return apiFetch(`/campaigns/${id}/approve`, { method: 'PATCH', token, cache: 'no-store' });
}

export function rejectCampaign(id, token, reason) {
  return apiFetch(`/campaigns/${id}/reject`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ reason }),
    cache: 'no-store',
  });
}

export function requestCampaignRevision(id, token, comment) {
  return apiFetch(`/campaigns/${id}/request-revision`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ comment }),
    cache: 'no-store',
  });
}

export function editCampaign(id, token, payload) {
  return apiFetch(`/campaigns/${id}/edit`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

export function pauseCampaign(id, token, reason) {
  return apiFetch(`/campaigns/${id}/pause`, {
    method: 'PATCH',
    token,
    body: JSON.stringify({ reason }),
    cache: 'no-store',
  });
}

export function resumeCampaign(id, token) {
  return apiFetch(`/campaigns/${id}/resume`, { method: 'PATCH', token, cache: 'no-store' });
}

export function listAdvertisers(token) {
  return apiFetch('/campaigns/advertisers', { token, cache: 'no-store' });
}

export function setAdvertiserTag(id, token, payload) {
  return apiFetch(`/advertisers/${id}/tag`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

// --- Reels / Teasers ---
export function getTeasers(limit = 20) {
  return apiFetch(`/teasers?limit=${limit}`, { cache: 'no-store' });
}

// --- Hub Producteurs ---
export function listProducers(token, status) {
  const qs = status ? `?status=${status}` : '';
  return apiFetch(`/producers${qs}`, { token, cache: 'no-store' });
}

export function updateProducerStatus(id, token, payload) {
  return apiFetch(`/producers/${id}`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

export function setProducerTag(id, token, payload) {
  return apiFetch(`/producers/${id}/tag`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

export function getProducerRevenue(id, token) {
  return apiFetch(`/producers/${id}/revenue`, { token, cache: 'no-store' });
}

export function settleProducerRevenue(id, token) {
  return apiFetch(`/producers/${id}/revenue/settle`, { method: 'PATCH', token, cache: 'no-store' });
}

// --- Favoris / Ma Liste ---
export function listFavorites(token) {
  return apiFetch('/favorites', { token, cache: 'no-store' });
}

export function addFavorite(videoId, token) {
  return apiFetch(`/favorites/${videoId}`, { method: 'POST', token, cache: 'no-store' });
}

export function removeFavorite(videoId, token) {
  return apiFetch(`/favorites/${videoId}`, { method: 'DELETE', token, cache: 'no-store' });
}

// --- Command Center (Super-Admin) ---
export function getSystemHealth(token) {
  return apiFetch('/admin/health', { token, cache: 'no-store' });
}

export function listAuditLogs(token, { action, targetType, page = 1, limit = 50 } = {}) {
  const qs = new URLSearchParams({ page, limit, ...(action && { action }), ...(targetType && { targetType }) });
  return apiFetch(`/audit-logs?${qs}`, { token, cache: 'no-store' });
}

export function listUsersAdmin(token, { search, role, status } = {}) {
  const qs = new URLSearchParams({
    ...(search && { search }),
    ...(role && { role }),
    ...(status && { status }),
  });
  return apiFetch(`/users?${qs}`, { token, cache: 'no-store' });
}

export function setUserBlocked(id, token, payload) {
  return apiFetch(`/users/${id}/block`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

export function listVideosAdmin(token) {
  return apiFetch('/videos/admin/all', { token, cache: 'no-store' });
}

export function setVideoModeration(id, token, payload) {
  return apiFetch(`/videos/${id}/moderation`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

export function editVideoMetadata(id, token, payload) {
  return apiFetch(`/videos/${id}/metadata`, {
    method: 'PATCH',
    token,
    body: JSON.stringify(payload),
    cache: 'no-store',
  });
}

// --- Analytics ---
export function getAdAnalytics(token) {
  return apiFetch('/analytics/ads', { token, cache: 'no-store' });
}

export function getBandwidth(token) {
  return apiFetch('/analytics/bandwidth', { token, cache: 'no-store' });
}

export { API_URL, ApiError };
