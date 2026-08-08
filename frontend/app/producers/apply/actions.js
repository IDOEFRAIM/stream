'use server';

import { API_URL, ApiError } from '../../../lib/api';

// Formulaire texte pur (pas de fichier) : un fetch JSON classique suffit,
// pas besoin de FormData/multipart ici contrairement à /advertise.
export async function submitProducerApplicationAction(prevState, formData) {
  const payload = {
    fullName: formData.get('fullName'),
    companyName: formData.get('companyName') || '',
    email: formData.get('email'),
    phone: formData.get('phone') || '',
    contentType: formData.get('contentType'),
    catalogDescription: formData.get('catalogDescription'),
    portfolioUrl: formData.get('portfolioUrl') || '',
  };

  try {
    const res = await fetch(`${API_URL}/producers`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload),
    });
    const data = await res.json();
    if (!res.ok) throw new ApiError(data.message, res.status);
    return { success: true, message: data.message };
  } catch (err) {
    return { success: false, error: err instanceof ApiError ? err.message : 'Échec de la soumission' };
  }
}
