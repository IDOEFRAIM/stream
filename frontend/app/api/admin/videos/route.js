import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL } from '../../../../lib/api';
import { SESSION_COOKIE } from '../../../../lib/session';

export const runtime = 'nodejs';

// Proxy d'upload : le JWT reste en cookie httpOnly (inaccessible en JS
// côté navigateur, donc protégé contre le vol par XSS), mais le client a
// quand même besoin d'un endpoint pour obtenir une progression d'upload
// (XHR/fetch progress), ce que les Server Actions n'exposent pas encore.
//
// `request.body` est un ReadableStream : on le relaie tel quel vers Express
// sans le charger en mémoire, `duplex: 'half'` est requis par undici pour
// envoyer un corps de requête streamé.
export async function POST(request) {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: 'Non authentifié' }, { status: 401 });
  }

  const contentType = request.headers.get('content-type');

  const upstream = await fetch(`${API_URL}/videos`, {
    method: 'POST',
    headers: {
      'Content-Type': contentType,
      Authorization: `Bearer ${token}`,
    },
    body: request.body,
    duplex: 'half',
  });

  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data, { status: upstream.status });
}
