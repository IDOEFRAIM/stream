import { NextResponse } from 'next/server';
import { getProducerRevenue } from '../../../../../../lib/api';
import { getCurrentUser } from '../../../../../../lib/session';

export const runtime = 'nodejs';

// Proxy pour ProducerRevenueModal (client component) : le rapport de
// reversement nécessite le token admin, gardé côté serveur (cookie httpOnly).
export async function GET(_request, { params }) {
  const user = await getCurrentUser();
  if (!user || user.role !== 'admin') {
    return NextResponse.json({ message: 'Non autorisé' }, { status: 403 });
  }

  try {
    const data = await getProducerRevenue(params.id, user.token);
    return NextResponse.json(data);
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: err.status || 500 });
  }
}
