'use server';

import { revalidatePath } from 'next/cache';
import {
  approveCampaign,
  rejectCampaign,
  requestCampaignRevision,
  editCampaign,
  pauseCampaign,
  resumeCampaign,
  setAdvertiserTag,
} from '../../../lib/api';
import { getCurrentUser } from '../../../lib/session';

// Le token admin est re-dérivé côté serveur via le cookie httpOnly — jamais
// transmis par le client, qui ne fait que déclencher l'action.
async function requireAdmin() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') throw new Error('Non autorisé');
  return user;
}

export async function approveCampaignAction(campaignId) {
  const user = await requireAdmin();
  await approveCampaign(campaignId, user.token);
  revalidatePath('/admin/ads');
}

export async function rejectCampaignAction(campaignId, reason) {
  const user = await requireAdmin();
  await rejectCampaign(campaignId, user.token, reason);
  revalidatePath('/admin/ads');
}

export async function requestRevisionAction(campaignId, comment) {
  const user = await requireAdmin();
  await requestCampaignRevision(campaignId, user.token, comment);
  revalidatePath('/admin/ads');
}

export async function editCampaignAction(campaignId, payload) {
  const user = await requireAdmin();
  await editCampaign(campaignId, user.token, payload);
  revalidatePath('/admin/ads');
}

export async function pauseCampaignAction(campaignId, reason) {
  const user = await requireAdmin();
  await pauseCampaign(campaignId, user.token, reason);
  revalidatePath('/admin/ads');
}

export async function resumeCampaignAction(campaignId) {
  const user = await requireAdmin();
  await resumeCampaign(campaignId, user.token);
  revalidatePath('/admin/ads');
}

export async function setAdvertiserTagAction(advertiserId, tag, reason) {
  const user = await requireAdmin();
  await setAdvertiserTag(advertiserId, user.token, { tag, reason });
  revalidatePath('/admin/partners');
  revalidatePath('/admin/ads');
}
