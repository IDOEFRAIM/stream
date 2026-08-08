'use client';

import { useState, useTransition } from 'react';
import Modal from './Modal';
import { editCampaignAction } from '../app/admin/ads/actions';

const REGIONS = [
  { value: '', label: 'Toutes les régions' },
  { value: 'senegal', label: 'Sénégal' },
  { value: 'cote_ivoire', label: "Côte d'Ivoire" },
  { value: 'mali', label: 'Mali' },
  { value: 'burkina_faso', label: 'Burkina Faso' },
  { value: 'benin', label: 'Bénin' },
  { value: 'togo', label: 'Togo' },
  { value: 'niger', label: 'Niger' },
  { value: 'guinee', label: 'Guinée' },
  { value: 'nigeria', label: 'Nigeria' },
  { value: 'ghana', label: 'Ghana' },
];

const CONNECTION_TYPES = [
  { value: '', label: 'Toutes connexions' },
  { value: 'wifi', label: 'Wifi' },
  { value: '4g', label: '4G' },
  { value: '3g', label: '3G' },
  { value: '2g', label: '2G / lente' },
];

const CATEGORIES = [
  { value: '', label: 'Toutes les catégories' },
  { value: 'film', label: 'Films' },
  { value: 'serie', label: 'Séries' },
  { value: 'musique', label: 'Musique' },
  { value: 'education', label: 'Documentaires & Éducation' },
  { value: 'sport', label: 'Sport' },
  { value: 'actualite', label: 'Actualités' },
];

// Budget saisi en XOF (unité courante) côté UI, converti en centimes pour
// l'API — cohérent avec RevenueEntry/Campaign.spentEstimate qui stockent
// tout en centimes pour éviter les erreurs d'arrondi flottant.
export default function CampaignEditModal({ campaign, onClose }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    budget: campaign.budget ? Math.round(campaign.budget / 100) : 0,
    impressionCap: campaign.impressionCap || 0,
    targetCategory: campaign.targetCategory || '',
    targetRegion: campaign.targetRegion || '',
    targetConnectionType: campaign.targetConnectionType || '',
    placement: campaign.placement,
    type: campaign.type,
  });

  const submit = (e) => {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      try {
        await editCampaignAction(campaign._id, {
          budget: Math.round(Number(form.budget) * 100),
          impressionCap: Number(form.impressionCap),
          targetCategory: form.targetCategory,
          targetRegion: form.targetRegion,
          targetConnectionType: form.targetConnectionType,
          placement: form.placement,
          type: form.type,
        });
        onClose();
      } catch (err) {
        setError(err.message);
      }
    });
  };

  return (
    <Modal title={`Modifier — ${campaign.title}`} onClose={onClose}>
      <form onSubmit={submit} className="space-y-4">
        {error && <p className="text-sm text-red-400">{error}</p>}

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Budget (XOF)</label>
            <input
              type="number"
              min={0}
              value={form.budget}
              onChange={(e) => setForm({ ...form, budget: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
            <p className="text-[11px] text-neutral-500 mt-1">0 = pas de plafond budgétaire</p>
          </div>
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Plafond d'impressions</label>
            <input
              type="number"
              min={0}
              value={form.impressionCap}
              onChange={(e) => setForm({ ...form, impressionCap: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>
        </div>

        <div>
          <label className="text-xs text-neutral-400 block mb-1">Format</label>
          <div className="grid grid-cols-2 gap-2">
            {['banner', 'preroll'].map((t) => (
              <label
                key={t}
                className={`flex items-center justify-center text-sm rounded px-3 py-2 border cursor-pointer ${
                  form.type === t ? 'border-red-500 bg-red-500/10' : 'border-white/15 text-neutral-300'
                }`}
              >
                <input
                  type="radio"
                  name="type"
                  className="sr-only"
                  checked={form.type === t}
                  onChange={() => setForm({ ...form, type: t, placement: t === 'preroll' ? 'preroll' : form.placement })}
                />
                {t === 'banner' ? 'Bannière' : 'Pre-roll'}
              </label>
            ))}
          </div>
          <p className="text-[11px] text-neutral-500 mt-1">
            Basculer le format repasse la campagne en révision si elle est active.
          </p>
        </div>

        {form.type === 'banner' && (
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Emplacement</label>
            <select
              value={form.placement}
              onChange={(e) => setForm({ ...form, placement: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            >
              <option value="home_feed">Page d'accueil</option>
              <option value="watch_page">Autour du lecteur</option>
            </select>
          </div>
        )}

        <div className="grid grid-cols-3 gap-3">
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Catégorie ciblée</label>
            <select
              value={form.targetCategory}
              onChange={(e) => setForm({ ...form, targetCategory: e.target.value })}
              className="w-full bg-neutral-800 rounded px-2 py-2 text-xs outline-none focus:ring-2 focus:ring-red-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Région ciblée</label>
            <select
              value={form.targetRegion}
              onChange={(e) => setForm({ ...form, targetRegion: e.target.value })}
              className="w-full bg-neutral-800 rounded px-2 py-2 text-xs outline-none focus:ring-2 focus:ring-red-500"
            >
              {REGIONS.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="text-xs text-neutral-400 block mb-1">Connexion ciblée</label>
            <select
              value={form.targetConnectionType}
              onChange={(e) => setForm({ ...form, targetConnectionType: e.target.value })}
              className="w-full bg-neutral-800 rounded px-2 py-2 text-xs outline-none focus:ring-2 focus:ring-red-500"
            >
              {CONNECTION_TYPES.map((c) => (
                <option key={c.value} value={c.value}>
                  {c.label}
                </option>
              ))}
            </select>
          </div>
        </div>

        <button
          type="submit"
          disabled={isPending}
          className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {isPending ? 'Enregistrement...' : 'Enregistrer les modifications'}
        </button>
      </form>
    </Modal>
  );
}
