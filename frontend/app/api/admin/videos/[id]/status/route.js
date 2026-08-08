import { NextResponse } from 'next/server';
import { revalidateTag, revalidatePath } from 'next/cache';
import { getVideoStatus } from '../../../../../../lib/api';

export const runtime = 'nodejs';

// Proxy léger pour le polling de statut côté client pendant le transcodage.
// Évite d'exposer l'URL de l'API Express au navigateur (pas de NEXT_PUBLIC_*).
//
// Le catalogue public (`getVideos`, voir lib/api.js) est mis en cache 60s
// pour un accueil rapide — sans invalidation explicite, une vidéo qui finit
// de transcoder pendant ce créneau resterait invisible jusqu'à expiration
// naturelle du cache. On invalide donc le tag dès que ce polling observe
// la transition vers 'ready' (idempotent : sans effet si déjà invalidé).
export async function GET(_request, { params }) {
  try {
    const data = await getVideoStatus(params.id);
    if (data.status === 'ready') {
      revalidateTag('videos');
      revalidatePath('/');
    }
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: err.status || 500 });
  }
}
