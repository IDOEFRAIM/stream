import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL } from '../../../../../../lib/api';
import { SESSION_COOKIE } from '../../../../../../lib/session';

export const runtime = 'nodejs';

// Miniature = petit fichier (5 Mo max côté API), mais on garde le même
// pattern de proxy streaming que les uploads volumineux pour la cohérence
// et parce que le cookie httpOnly doit de toute façon rester côté serveur.
export async function POST(request, { params }) {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: 'Non authentifié' }, { status: 401 });
  }

  const contentType = request.headers.get('content-type');

  const upstream = await fetch(`${API_URL}/videos/${params.id}/thumbnail`, {
    method: 'POST',
    headers: { 'Content-Type': contentType, Authorization: `Bearer ${token}` },
    body: request.body,
    duplex: 'half',
  });

  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data, { status: upstream.status });
}
