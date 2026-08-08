'use client';

import { useRef, useState } from 'react';
import { useFormState, useFormStatus } from 'react-dom';
import { submitCampaignAction } from '../app/advertise/actions';

const CATEGORIES = [
  { value: '', label: 'Toutes les catégories' },
  { value: 'film', label: 'Films' },
  { value: 'serie', label: 'Séries' },
  { value: 'musique', label: 'Musique' },
  { value: 'education', label: 'Documentaires & Éducation' },
  { value: 'sport', label: 'Sport' },
  { value: 'actualite', label: 'Actualités' },
];

function SubmitButton() {
  const { pending } = useFormStatus();
  return (
    <button
      type="submit"
      disabled={pending}
      className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
    >
      {pending ? 'Envoi...' : 'Soumettre la campagne'}
    </button>
  );
}

export default function CampaignSubmissionForm() {
  const [state, formAction] = useFormState(submitCampaignAction, null);
  const [type, setType] = useState('banner');
  const [file, setFile] = useState(null);
  const [dragActive, setDragActive] = useState(false);
  const inputRef = useRef(null);
  const formRef = useRef(null);

  const accept = type === 'preroll' ? 'video/*' : 'image/*';

  const handleFiles = (fileList) => {
    const picked = fileList?.[0];
    if (picked) setFile(picked);
  };

  if (state?.success) {
    return (
      <div className="bg-neutral-900 rounded-lg p-8 text-center">
        <p className="text-lg font-semibold text-green-400">Demande envoyée !</p>
        <p className="text-sm text-neutral-400 mt-2">
          {state.message || 'Notre équipe examine votre campagne et revient vers vous sous 48h.'}
        </p>
      </div>
    );
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4 bg-neutral-900 rounded-lg p-6">
      {state?.error && <p className="text-sm text-red-400">{state.error}</p>}

      {/* Type de campagne */}
      <div>
        <label className="text-xs text-neutral-400 block mb-1.5">Format publicitaire</label>
        <div className="grid grid-cols-2 gap-2">
          {[
            { value: 'banner', label: 'Bannière (image)' },
            { value: 'preroll', label: 'Spot vidéo pre-roll' },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`flex items-center justify-center text-sm rounded px-3 py-2 border cursor-pointer ${
                type === opt.value ? 'border-red-500 bg-red-500/10' : 'border-white/15 text-neutral-300'
              }`}
            >
              <input
                type="radio"
                name="type"
                value={opt.value}
                checked={type === opt.value}
                onChange={(e) => {
                  setType(e.target.value);
                  setFile(null);
                }}
                className="sr-only"
              />
              {opt.label}
            </label>
          ))}
        </div>
      </div>

      {/* Emplacement — pertinent uniquement pour les bannières */}
      {type === 'banner' ? (
        <div>
          <label className="text-xs text-neutral-400 block mb-1.5">Emplacement</label>
          <select
            name="placement"
            required
            className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
          >
            <option value="home_feed">Page d'accueil (entre les carrousels)</option>
            <option value="watch_page">Autour du lecteur vidéo</option>
          </select>
        </div>
      ) : (
        <input type="hidden" name="placement" value="preroll" />
      )}

      <div>
        <label className="text-xs text-neutral-400 block mb-1.5">Cible (catégorie de contenu)</label>
        <select
          name="targetCategory"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        >
          {CATEGORIES.map((c) => (
            <option key={c.value} value={c.value}>
              {c.label}
            </option>
          ))}
        </select>
      </div>

      {/* Zone de dépôt du média */}
      <div>
        <label className="text-xs text-neutral-400 block mb-1.5">
          {type === 'preroll' ? 'Spot vidéo (5 à 15 secondes recommandé)' : 'Visuel de la bannière'}
        </label>
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setDragActive(true);
          }}
          onDragLeave={() => setDragActive(false)}
          onDrop={(e) => {
            e.preventDefault();
            setDragActive(false);
            handleFiles(e.dataTransfer.files);
          }}
          onClick={() => inputRef.current?.click()}
          className={`border-2 border-dashed rounded-lg p-6 text-center cursor-pointer transition-colors ${
            dragActive ? 'border-red-500 bg-red-500/5' : 'border-white/20 hover:border-white/40'
          }`}
        >
          <input
            ref={inputRef}
            name="media"
            type="file"
            accept={accept}
            required
            className="hidden"
            onChange={(e) => handleFiles(e.target.files)}
          />
          {file ? (
            <p className="text-sm">{file.name}</p>
          ) : (
            <p className="text-sm text-neutral-400">Glissez-déposez un fichier ou cliquez pour parcourir</p>
          )}
        </div>
      </div>

      <input
        name="title"
        required
        placeholder="Titre de la campagne"
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />
      <textarea
        name="description"
        rows={2}
        placeholder="Description (facultatif)"
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />
      <input
        name="clickThroughUrl"
        type="url"
        required
        placeholder="Lien de destination (https://...)"
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        <input
          name="advertiserName"
          required
          placeholder="Nom de l'entreprise"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
        <input
          name="advertiserEmail"
          type="email"
          required
          placeholder="Email de contact"
          className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
        />
      </div>
      <input
        name="advertiserPhone"
        placeholder="Téléphone (facultatif, WhatsApp/Mobile Money)"
        className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
      />

      <SubmitButton />
    </form>
  );
}
