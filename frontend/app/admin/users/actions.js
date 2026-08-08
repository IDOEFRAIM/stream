'use server';

import { revalidatePath } from 'next/cache';
import { setUserBlocked } from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

export async function toggleUserBlockAction(userId, blocked, reason = '') {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('Non autorisé');

  await setUserBlocked(userId, user.token, { blocked, reason });
  revalidatePath('/admin/users');
}
