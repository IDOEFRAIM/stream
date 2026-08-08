'use client';

import { useEffect } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { registerAction } from '../actions/auth';
import { useUser } from '../../providers/UserProvider';

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
    >
      {pending ? 'Création...' : "S'inscrire"}
    </button>
  );
}

export default function RegisterPage() {
  const [state, formAction] = useFormState(registerAction, null);
  const { setUser } = useUser();
  const router = useRouter();

  useEffect(() => {
    if (state?.success) {
      setUser(state.user);
      router.push('/');
      router.refresh();
    }
  }, [state, setUser, router]);

  return (
    <main className="min-h-[80vh] flex items-center justify-center px-4">
      <form action={formAction} className="w-full max-w-sm bg-neutral-900 rounded-lg p-6 space-y-4">
        <h1 className="text-xl font-bold">Créer un compte</h1>

        {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

        <input
          name="name"
          required
          placeholder="Nom"
          className="w-full bg-neutral-800 rounded px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className="w-full bg-neutral-800 rounded px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <input
          name="password"
          type="password"
          required
          minLength={6}
          placeholder="Mot de passe (6 caractères min.)"
          className="w-full bg-neutral-800 rounded px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />

        <SubmitButton />

        <p className="text-xs text-neutral-400 text-center">
          Déjà un compte ?{' '}
          <Link href="/login" className="text-red-500">
            Connectez-vous
          </Link>
        </p>
      </form>
    </main>
  );
}
