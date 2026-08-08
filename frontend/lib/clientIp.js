import 'server-only';

// Extrait l'IP réelle du visiteur depuis la requête entrante Next.js, pour
// la relayer à Express (voir lib/api.js) qui en a besoin pour la
// géolocalisation IP côté serveur (utils/geo.js, backend). En dev local
// sans reverse proxy devant Next.js, `x-forwarded-for` est absent — c'est
// attendu, la résolution retombera sur "unknown" côté Express.
export function getClientIp(request) {
  const xff = request.headers.get('x-forwarded-for');
  return xff ? xff.split(',')[0].trim() : null;
}
