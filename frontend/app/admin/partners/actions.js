'use server';

import { revalidatePath } from 'next/cache';
import { setProducerTag, settleProducerRevenue } from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('Non autorisé');
  return user;
}

export async function setProducerTagAction(producerId, tag, reason) {
  const user = await requireAdmin();
  await setProducerTag(producerId, user.token, { tag, reason });
  revalidatePath('/admin/partners');
  revalidatePath('/admin/content');
}

export async function settleProducerRevenueAction(producerId) {
  const user = await requireAdmin();
  await settleProducerRevenue(producerId, user.token);
  revalidatePath('/admin/partners');
}
