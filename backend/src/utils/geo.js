const geoip = require('geoip-lite');

// Base de données embarquée (pas d'appel réseau tiers, pas de clé API,
// aucune donnée envoyée à un service externe) — précision au pays, pas à la
// ville (le niveau ville nécessiterait un service payant plus précis, hors
// scope V1). Renvoie 'unknown' pour les IP privées (Docker local, réseaux
// internes) : c'est le comportement attendu tant que l'app n'est pas
// derrière un vrai reverse proxy exposé publiquement.
function resolveCountry(ip) {
  if (!ip) return 'unknown';
  // IPv4-mapped IPv6 (ex: ::ffff:172.18.0.1), fréquent derrière Docker/Express
  const normalized = ip.replace(/^::ffff:/, '');
  const result = geoip.lookup(normalized);
  return result?.country || 'unknown';
}

// Traduit le code pays ISO (geoip-lite) vers les valeurs de Campaign.targetRegion.
// Résolu côté serveur, jamais accepté en paramètre client : un annonceur
// paie pour cibler un pays précis, le client ne doit pas pouvoir se
// déclarer dans une région pour débloquer des pubs qui ne le concernent pas.
const COUNTRY_TO_REGION = {
  SN: 'senegal', CI: 'cote_ivoire', ML: 'mali', BF: 'burkina_faso', BJ: 'benin',
  TG: 'togo', NE: 'niger', GN: 'guinee', NG: 'nigeria', GH: 'ghana',
};

function resolveRegion(ip) {
  const country = resolveCountry(ip);
  return COUNTRY_TO_REGION[country] || '';
}

module.exports = { resolveCountry, resolveRegion };
