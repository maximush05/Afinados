import { m } from 'framer-motion';
import { Gauge, Library, Music2, Plus, Search } from 'lucide-react';
import { useState } from 'react';
import { Empty, PageHeader, stagger } from '../components/ui';
import { canEditSongs } from '../lib/roles';
import { displayKey } from '../lib/chords';
import { href } from '../lib/router';
import { useApp } from '../store/AppStore';

const tempoColor = (bpm: number) => (bpm < 80 ? '#00F0FF' : bpm < 110 ? '#FACC15' : '#FF3B5C');

export default function Repertoire() {
  const { data, roles } = useApp();
  const [q, setQ] = useState('');
  const [tag, setTag] = useState<string | null>(null);
  const tags = [...new Set(data.songs.flatMap((s) => s.tags))].sort();
  const n = data.settings.notation;
  const list = data.songs
    .filter((s) => (s.title + ' ' + s.artist + ' ' + s.content).toLowerCase().includes(q.toLowerCase()))
    .filter((s) => !tag || s.tags.includes(tag))
    .sort((a, b) => a.title.localeCompare(b.title));

  return (
    <>
      <PageHeader
        title="Repertorio"
        subtitle={`${data.songs.length} canciones compartidas con todo el equipo`}
        icon={<Library className="text-guitarra" />}
        action={
          canEditSongs(roles) && (
            <a href={href('cancion', 'nueva')} className="btn-primary px-3">
              <Plus size={16} /> <span className="hidden sm:inline">Nueva</span>
            </a>
          )
        }
      />
      <div className="relative mb-3">
        <Search size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-500" />
        <input className="input pl-10" placeholder="Buscar por título, artista o letra…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {[null, ...tags].map((t) => (
          <button key={t ?? 'all'} onClick={() => setTag(t)} className={`chip shrink-0 ${tag === t ? 'border-guitarra/60 bg-guitarra/15 text-guitarra' : 'border-white/10 text-slate-400'}`}>
            {t ?? 'Todas'}
          </button>
        ))}
      </div>

      {list.length === 0 && <Empty icon={<Music2 size={28} />} title="No encontramos canciones" text="Probá con otra búsqueda." />}
      <m.div className="grid gap-2.5 sm:grid-cols-2" variants={stagger.container} initial="hidden" animate="show">
        {list.map((s) => (
          <m.a key={s.id} variants={stagger.item} href={href('cancion', s.id)} className="glass group flex items-center gap-3 p-3 transition hover:bg-white/[0.07]">
            <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-guitarra/30 bg-guitarra/10 font-mono text-base font-bold text-guitarra">
              {displayKey(s.key, n)}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-semibold">{s.title}</span>
              <span className="block truncate text-xs text-slate-400">{s.artist}</span>
              <span className="mt-1 flex items-center gap-2 text-[11px] text-slate-400">
                <span className="flex items-center gap-1" style={{ color: tempoColor(s.bpm) }}>
                  <Gauge size={11} /> {s.bpm} BPM
                </span>
                <span>{s.timeSignature}</span>
                <span className="truncate">{s.tags.join(' · ')}</span>
              </span>
            </span>
          </m.a>
        ))}
      </m.div>
    </>
  );
}
