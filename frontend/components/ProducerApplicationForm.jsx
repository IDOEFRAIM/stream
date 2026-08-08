'use client';

import { useFormState, useFormStatus } from 'react-dom';
import { submitProducerApplicationAction } from '../app/producers/apply/actions';

const CONTENT_TYPES = [
  { value: 'long-metrage', label: 'Long-métrage' },
  { value: 'serie', label: 'Série' },
  { value: 'documentaire', label: 'Documentaire' },
  { value: 'court-metrage', label: 'Court-métrage' },
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
    >
      {pending ? 'Envoi...' : 'Envoyer ma candidature'}
    </button>
  );
}

export default function ProducerApplicationForm() {
  const [state, formAction] = useFormState(submitProducerApplicationAction, null);

  if (state?.success) {
    return (
      <div className="bg-neutral-900 rounded-lg p-8 text-center">
        <p className="text-lg font-semibold text-green-400">Candidature envoyée !</p>
        <p className="text-sm text-neutral-400 mt-2">
          {state.message || 'Notre équipe vous recontacte sous 72h.'}
        </p>
      </div>
    );
  }

  return (
    <form action={formAction} className="space-y-4 bg-neutral-900 rounded-lg p-6">
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

      <div>
        <label className="text-xs text-neutral-400 block mb-1.5">Type de contenu</label>
        <select
          name="contentType"
          required
          defaultValue=""
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        >
          <option value="" disabled>
            Sélectionnez un type
          </option>
          {CONTENT_TYPES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      <textarea
        name="catalogDescription"
        required
        rows={4}
        placeholder="Décrivez votre catalogue : titres, nombre d'œuvres, genre, année de production..."
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />

      <input
        name="portfolioUrl"
        type="url"
        placeholder="Lien vers un extrait ou une œuvre existante (YouTube, Vimeo...)"
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="fullName"
          required
          placeholder="Nom complet"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <input
          name="companyName"
          placeholder="Société de production (facultatif)"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="email"
          type="email"
          required
          placeholder="Email"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <input
          name="phone"
          placeholder="Téléphone (WhatsApp/Mobile Money)"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>

      <SubmitButton />
    </form>
  );
}
