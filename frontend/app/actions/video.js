'use server';

import { registerView, registerShare } from '../../lib/api';

// Appelée directement depuis le composant client VideoPlayer au démarrage
// de la lecture — pas besoin d'exposer de route API publique pour ça.
export async function registerViewAction(videoId) {
  try {
    await registerView(videoId);
  } catch {
    // Le comptage de vues n'est jamais bloquant pour l'expérience de lecture
  }
}

// Appelée depuis SocialActionsBar au clic sur "Partager sur WhatsApp" —
// le lien reste un simple wa.me, mais chaque partage initié est comptabilisé.
export async function registerShareAction(videoId) {
  try {
    await registerShare(videoId);
  } catch {
    // Ne doit jamais bloquer l'ouverture de WhatsApp
  }
}
