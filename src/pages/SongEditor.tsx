import { ArrowLeft, Save, Trash2 } from 'lucide-react';
import { useState } from 'react';
import type { Song } from '../types';
import { ChordSheet } from '../components/ChordSheet';
import { Card, Empty, Field } from '../components/ui';
import { canEditSongs } from '../lib/roles';
import { goBack, navigate } from '../lib/router';
import { useApp } from '../store/AppStore';

const KEYS = ['C', 'C#', 'Db', 'D', 'Eb', 'E', 'F', 'F#', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const ALL_KEYS = [...KEYS, ...KEYS.map((k) => k + 'm')];

const TEMPLATE = `{Verso 1}
[G]Escribí la letra con los [D]acordes
[Em]entre corchetes antes de la [C]sílaba

{Coro}
[G]Las secciones van entre [D]llaves`;

export default function SongEditor({ songId }: { songId?: string }) {
  const { data, actions, roles } = useApp();
  const existing = songId ? data.songs.find((s) => s.id === songId) : undefined;
  const [s, setS] = useState<Omit<Song, 'id' | 'createdAt'> & Partial<Song>>(
    existing ?? { title: '', artist: '', key: 'G', bpm: 80, timeSignature: '4/4', tags: [], content: TEMPLATE },
  );
  const [tags, setTags] = useState((existing?.tags ?? []).join(', '));

  if (!canEditSongs(roles)) return <Empty icon={<Save size={28} />} title="Solo Director, Moderador o Admin pueden editar canciones" />;
  if (songId && !existing) return <Empty icon={<Save size={28} />} title="Canción no encontrada" />;

  const save = async () => {
    const payload = { ...s, tags: tags.split(',').map((t) => t.trim()).filter(Boolean) };
    await actions.saveSong(payload);
    navigate('repertorio');
  };

  return (
    <>
      <button className="mb-4 flex items-center gap-1 text-sm text-slate-400 hover:text-white" onClick={() => goBack(['repertorio'])}>
        <ArrowLeft size={16} /> Volver
      </button>
      <h1 className="mb-5 text-2xl font-bold">{existing ? 'Editar canción' : 'Nueva canción'}</h1>
      <div className="grid gap-5 lg:grid-cols-2">
        <div>
          <Field label="Título">
            <input className="input" value={s.title} onChange={(e) => setS({ ...s, title: e.target.value })} />
          </Field>
          <Field label="Artista / autor">
            <input className="input" value={s.artist} onChange={(e) => setS({ ...s, artist: e.target.value })} />
          </Field>
          <div className="grid grid-cols-3 gap-3">
            <Field label="Tono">
              <select className="input" value={s.key} onChange={(e) => setS({ ...s, key: e.target.value })}>
                {ALL_KEYS.map((k) => (
                  <option key={k}>{k}</option>
                ))}
              </select>
            </Field>
            <Field label="BPM">
              <input type="number" min={30} max={240} className="input" value={s.bpm} onChange={(e) => setS({ ...s, bpm: Number(e.target.value) })} />
            </Field>
            <Field label="Compás">
              <select className="input" value={s.timeSignature} onChange={(e) => setS({ ...s, timeSignature: e.target.value })}>
                {['4/4', '3/4', '6/8', '2/4', '12/8'].map((t) => (
                  <option key={t}>{t}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Etiquetas" hint="Separadas por coma">
            <input className="input" value={tags} onChange={(e) => setTags(e.target.value)} placeholder="Adoración, Lenta" />
          </Field>
          <Field label="Letra y acordes" hint="[Acorde] antes de la sílaba · {Sección} en su propia línea">
            <textarea className="input min-h-[320px] font-mono text-[13px] leading-relaxed" value={s.content} onChange={(e) => setS({ ...s, content: e.target.value })} spellCheck={false} />
          </Field>
          <div className="flex gap-2">
            <button className="btn-primary flex-1" disabled={!s.title.trim()} onClick={save}>
              <Save size={16} /> Guardar
            </button>
            {existing && (
              <button
                className="btn-danger"
                onClick={async () => {
                  if (!confirm(`¿Eliminar "${existing.title}" del repertorio?`)) return;
                  await actions.removeSong(existing.id);
                  navigate('repertorio');
                }}
              >
                <Trash2 size={16} />
              </button>
            )}
          </div>
        </div>
        <div>
          <p className="label">Vista previa</p>
          <Card className="sticky top-20 max-h-[75dvh] overflow-auto">
            <ChordSheet content={s.content} songKey={s.key} transpose={0} notation={data.settings.notation} />
          </Card>
        </div>
      </div>
    </>
  );
}
