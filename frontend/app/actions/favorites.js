'use server';

import { revalidatePath } from 'next/cache';
import { addFavorite, removeFavorite } from '../../lib/api';
import { getCurrentUser } from '../../lib/session';

// `nextState` est l'état voulu APRÈS l'action (déterminé côté client de
// façon optimiste) : le composant sait déjà s'il vient d'ajouter ou de
// retirer, pas besoin d'aller relire l'état avant d'agir.
export async function toggleFavoriteAction(videoId, nextState) {
  const user = await getCurrentUser();
  if (!user) throw new Error('Connectez-vous pour ajouter à Ma Liste');

  if (nextState) {
    await addFavorite(videoId, user.token);
  } else {
    await removeFavorite(videoId, user.token);
  }
  revalidatePath('/my-list');
}
