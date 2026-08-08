import { NextResponse } from 'next/server';

const SESSION_COOKIE = 'streamwa_token';

// Filtrage rapide en edge : redirige immédiatement si aucun cookie de
// session n'existe. On ne décode/valide pas le JWT ici (le rôle admin est
// revérifié côté serveur via l'API Express dans app/admin/upload/page.js) —
// ça éviterait un aller-retour edge->Node inutile pour le cas non-connecté.
export function middleware(request) {
  const hasSession = request.cookies.has(SESSION_COOKIE);

  if (!hasSession) {
    const loginUrl = new URL('/login', request.url);
    return NextResponse.redirect(loginUrl);
  }

  return NextResponse.next();
}

export const config = {
  matcher: ['/admin/:path*'],
};
