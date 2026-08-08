'use client';

// Best-effort, réutilisé par BannerAd/PrerollAdPlayer pour le ciblage
// publicitaire par type de connexion (Campaign.targetConnectionType).
// `navigator.connection.type` ('wifi') est peu supporté ; `effectiveType`
// ('4g'/'3g'/'2g'/'slow-2g') est plus fiable côté Chrome/Android — dominant
// sur ce marché. Retourne '' si l'API n'est pas disponible (Safari...),
// auquel cas le ciblage par connexion n'exclut simplement aucune campagne.
export function detectConnectionType() {
  if (typeof navigator === 'undefined') return '';
  const connection = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
  if (!connection) return '';

  if (connection.type === 'wifi') return 'wifi';
  if (connection.effectiveType === 'slow-2g') return '2g';
  if (['2g', '3g', '4g'].includes(connection.effectiveType)) return connection.effectiveType;
  return '';
}
