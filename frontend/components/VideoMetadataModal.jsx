'use client';

import { useState, useTransition } from 'react';
import Modal from './Modal';
import { editVideoMetadataAction } from '../app/admin/content/actions';

const CATEGORIES = ['film', 'serie', 'musique', 'education', 'sport', 'actualite', 'autre'];

export default function VideoMetadataModal({ video, onClose }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    title: video.title,
    description: video.description || '',
    category: video.category,
  });
  const [thumbFile, setThumbFile] = useState(null);
  const [thumbUploading, setThumbUploading] = useState(false);
  const [thumbError, setThumbError] = useState('');

  const submitText = (e) => {
    e.preventDefault();
    setError('');
    startTransition(async () => {
      try {
        await editVideoMetadataAction(video._id, form);
      } catch (err) {
        setError(err.message);
      }
    });
  };

  const uploadThumbnail = async () => {
    if (!thumbFile) return;
    setThumbUploading(true);
    setThumbError('');
    try {
      const payload = new FormData();
      payload.append('thumbnail', thumbFile);
      const res = await fetch(`/api/admin/videos/${video._id}/thumbnail`, { method: 'POST', body: payload });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.message || "Échec de l'upload");
      }
      setThumbFile(null);
    } catch (err) {
      setThumbError(err.message);
    } finally {
      setThumbUploading(false);
    }
  };

  return (
    <Modal title={`Corriger — ${video.title}`} onClose={onClose} wide>
      <div className="space-y-6">
        <form onSubmit={submitText} className="space-y-3">
          {error && <p className="text-sm text-red-400">{error}</p>}

          <div>
            <label className="text-xs text-neutral-400 block mb-1">Titre</label>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="text-xs text-neutral-400 block mb-1">Synopsis</label>
            <textarea
              rows={4}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            />
          </div>

          <div>
            <label className="text-xs text-neutral-400 block mb-1">Catégorie</label>
            <select
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              className="w-full bg-neutral-800 rounded px-3 py-2 text-sm outline-none focus:ring-2 focus:ring-red-500"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>

          <button
            type="submit"
            disabled={isPending}
            className="w-full bg-red-600 hover:bg-red-700 rounded py-2.5 text-sm font-semibold disabled:opacity-50"
          >
            {isPending ? 'Enregistrement...' : 'Enregistrer les métadonnées'}
          </button>
        </form>

        <div className="border-t border-white/10 pt-4">
          <label className="text-xs text-neutral-400 block mb-2">Remplacer la miniature</label>
          {thumbError && <p className="text-xs text-red-400 mb-2">{thumbError}</p>}
          <div className="flex items-center gap-2">
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setThumbFile(e.target.files?.[0] || null)}
              className="text-xs flex-1"
            />
            <button
              type="button"
              disabled={!thumbFile || thumbUploading}
              onClick={uploadThumbnail}
              className="text-xs bg-white/10 hover:bg-white/20 px-3 py-2 rounded disabled:opacity-40"
            >
              {thumbUploading ? 'Envoi...' : 'Envoyer'}
            </button>
          </div>
        </div>
      </div>
    </Modal>
  );
}
