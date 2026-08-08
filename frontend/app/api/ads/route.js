import { NextResponse } from 'next/server';
import { serveAd } from '../../../lib/api';
import { getClientIp } from '../../../lib/clientIp';

export const runtime = 'nodejs';

// GET /api/ads?type=banner|preroll&placement=home_feed|watch_page|preroll&category=film&connectionType=
// Route API Next.js publique consommée par les composants client (BannerAd,
// PrerollAdPlayer) : évite d'exposer l'URL de l'API Express au navigateur,
// garde tout accès Mongo derrière le backend existant.
export async function GET(request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get('type');
  const placement = searchParams.get('placement');
  const category = searchParams.get('category') || '';
  const connectionType = searchParams.get('connectionType') || '';

  if (!type || !placement) {
    return NextResponse.json({ message: 'type et placement sont requis' }, { status: 400 });
  }

  try {
    const ad = await serveAd({ type, placement, category, connectionType, clientIp: getClientIp(request) });
    // `ad` est `null` si aucune campagne active ne correspond (le client le
    // traite comme "pas de pub à afficher"). Toujours 200 : un body JSON
    // `null` n'est pas valide sur une réponse 204 (pas de body autorisé).
    return NextResponse.json(ad);
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: err.status || 500 });
  }
}
