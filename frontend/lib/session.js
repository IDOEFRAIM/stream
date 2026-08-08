import 'server-only';
import { cache } from 'react';
import { cookies } from 'next/headers';
import { getMe } from './api';

export const SESSION_COOKIE = 'streamwa_token';

// L'API Express reste la seule source de vérité pour l'identité/le rôle :
// on ne décode jamais le JWT nous-mêmes, on revalide chaque requête contre
// /auth/me. `cache()` dédoublonne l'appel si plusieurs Server Components
// (layout + page) le demandent dans le même rendu.
export const getCurrentUser = cache(async function getCurrentUser() {
  const token = cookies().get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    const user = await getMe(token);
    return { ...user, token };
  } catch {
    return null;
  }
});
