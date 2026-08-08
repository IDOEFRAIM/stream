import { NextResponse } from 'next/server';
import { getSystemHealth } from '../../../../lib/api';
import { getCurrentUser } from '../../../../lib/session';

export const runtime = 'nodejs';

// Proxy pour le polling client du widget de supervision (SystemHealthPanel) :
// le token admin reste dans le cookie httpOnly, jamais exposé au navigateur.
export async function GET() {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 403 });
  }

  try {
    const health = await getSystemHealth(user.token);
    return NextResponse.json(health);
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: err.status || 500 });
  }
}
