'use server';

import { cookies } from 'next/headers';
import { loginRequest, registerRequest, ApiError } from '../../lib/api';
import { SESSION_COOKIE } from '../../lib/session';

const COOKIE_OPTIONS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax',
  path: '/',
  maxAge: 60 * 60 * 24 * 7, // 7 jours, aligné sur JWT_EXPIRES_IN côté API
};

function setSessionCookie(token) {
  cookies().set(SESSION_COOKIE, token, COOKIE_OPTIONS);
}

// Retourne { error } en cas d'échec plutôt que de throw : les formulaires
// clients lisent directement ce résultat (pattern useFormState-friendly).
export async function loginAction(prevState, formData) {
  const email = formData.get('email');
  const password = formData.get('password');

  try {
    const data = await loginRequest(email, password);
    setSessionCookie(data.token);
    return { success: true, user: { name: data.name, email: data.email, role: data.role } };
  } catch (err) {
    return { success: false, error: err instanceof ApiError ? err.message : 'Connexion impossible' };
  }
}

export async function registerAction(prevState, formData) {
  const name = formData.get('name');
  const email = formData.get('email');
  const password = formData.get('password');

  try {
    const data = await registerRequest(name, email, password);
    setSessionCookie(data.token);
    return { success: true, user: { name: data.name, email: data.email, role: data.role } };
  } catch (err) {
    return { success: false, error: err instanceof ApiError ? err.message : 'Inscription impossible' };
  }
}

export async function logoutAction() {
  cookies().delete(SESSION_COOKIE);
}
