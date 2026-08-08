'use client';

// `sendBeacon` survit à une navigation immédiate (clic sur une pub qui
// ouvre/quitte la page) contrairement à un fetch classique qui peut être
// annulé en plein vol. Fallback sur fetch keepalive pour les navigateurs
// qui ne supportent pas sendBeacon avec un Content-Type JSON.
export function trackAd(campaignId, payload) {
  const body = JSON.stringify(payload);
  const url = `/api/ads/${campaignId}/track`;

  if (navigator.sendBeacon) {
    const blob = new Blob([body], { type: 'application/json' });
    navigator.sendBeacon(url, blob);
    return;
  }

  fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/json' }, keepalive: true }).catch(
    () => {}
  );
}
