'use server';

import { revalidatePath } from 'next/cache';
import { updateProducerStatus } from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

export async function reviewProducerAction(producerId, status, extra = {}) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    throw new Error('Non autorisé');
  }

  await updateProducerStatus(producerId, user.token, { status, ...extra });
  revalidatePath('/admin/producers');
}
