import { NextResponse } from 'next/server';
import { trackAdEvent } from '../../../../../lib/api';
import { getClientIp } from '../../../../../lib/clientIp';

export const runtime = 'nodejs';

// POST /api/ads/:id/track  body: { type: 'impression'|'click', videoId?, placement? }
export async function POST(request, { params }) {
  const body = await request.json().catch(() => ({}));

  if (!['impression', 'click'].includes(body.type)) {
    return NextResponse.json({ message: 'type invalide' }, { status: 400 });
  }

  try {
    await trackAdEvent(params.id, { ...body, clientIp: getClientIp(request) });
    return new NextResponse(null, { status: 204 });
  } catch (err) {
    return NextResponse.json({ message: err.message }, { status: err.status || 500 });
  }
}
