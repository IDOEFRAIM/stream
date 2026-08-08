'use server';

import { API_URL, ApiError } from '../../lib/api';

// Les Server Actions Next.js acceptent nativement les File dans un
// FormData : pas besoin d'un Route Handler + XHR ici, ces fichiers sont
// petits (image ou spot de 15s) et aucune barre de progression n'est requise
// pour ce formulaire, contrairement à l'upload vidéo principal côté admin.
export async function submitCampaignAction(prevState, formData) {
  const type = formData.get('type');
  const mediaFile = formData.get('media');

  if (!mediaFile || mediaFile.size === 0) {
    return { success: false, error: 'Un visuel ou un spot vidéo est requis' };
  }

  // Reconstruit un FormData avec `type` explicitement en tête : l'API
  // Express doit connaître le type AVANT de recevoir le fichier pour
  // valider le bon format (image pour banner, vidéo pour preroll) — voir
  // backend/src/middleware/adUpload.js. On ne peut pas se fier à l'ordre
  // des champs tel que soumis par le navigateur.
  const upstreamForm = new FormData();
  upstreamForm.append('type', type);
  upstreamForm.append('advertiserName', formData.get('advertiserName'));
  upstreamForm.append('advertiserEmail', formData.get('advertiserEmail'));
  upstreamForm.append('advertiserPhone', formData.get('advertiserPhone') || '');
  upstreamForm.append('title', formData.get('title'));
  upstreamForm.append('description', formData.get('description') || '');
  upstreamForm.append('placement', formData.get('placement'));
  upstreamForm.append('targetCategory', formData.get('targetCategory') || '');
  upstreamForm.append('clickThroughUrl', formData.get('clickThroughUrl'));
  upstreamForm.append('media', mediaFile);

  try {
    const res = await fetch(`${API_URL}/campaigns`, { method: 'POST', body: upstreamForm });
    const data = await res.json();
    if (!res.ok) throw new ApiError(data.message, res.status);
    return { success: true, message: data.message };
  } catch (err) {
    return { success: false, error: err instanceof ApiError ? err.message : 'Échec de la soumission' };
  }
}
