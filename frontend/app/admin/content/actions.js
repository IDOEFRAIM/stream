'use server';

import { revalidatePath, revalidateTag } from 'next/cache';
import { setVideoModeration, editVideoMetadata } from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('Non autorisé');
  return user;
}

// Une suspension/réactivation ou une correction de métadonnées doit
// disparaître/apparaître dans le catalogue public immédiatement, pas
// attendre le TTL de 60s du cache du catalogue.
function revalidatePublicCatalog() {
  revalidateTag('videos');
  revalidatePath('/');
}

export async function moderateVideoAction(videoId, suspended, category = null, reason = '') {
  const user = await requireAdmin();
  await setVideoModeration(videoId, user.token, { suspended, category, reason });
  revalidatePath('/admin/content');
  revalidatePublicCatalog();
}

export async function editVideoMetadataAction(videoId, payload) {
  const user = await requireAdmin();
  await editVideoMetadata(videoId, user.token, payload);
  revalidatePath('/admin/content');
  revalidatePublicCatalog();
}
