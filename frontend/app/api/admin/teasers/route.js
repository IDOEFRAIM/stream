import { NextResponse } from 'next/server';
import { cookies } from 'next/headers';
import { API_URL } from '../../../../lib/api';
import { SESSION_COOKIE } from '../../../../lib/session';

export const runtime = 'nodejs';

// Même pattern de proxy streaming que /api/admin/videos (voir ce fichier
// pour le détail) : cookie httpOnly protégé côté navigateur, progression
// d'upload obtenue côté client via XHR sur cette route locale.
export async function POST(request) {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) {
    return NextResponse.json({ message: 'Non authentifié' }, { status: 401 });
  }

  const contentType = request.headers.get('content-type');

  const upstream = await fetch(`${API_URL}/teasers`, {
    method: 'POST',
    headers: { 'Content-Type': contentType, Authorization: `Bearer ${token}` },
    body: request.body,
    duplex: 'half',
  });

  const data = await upstream.json().catch(() => null);
  return NextResponse.json(data, { status: upstream.status });
}
