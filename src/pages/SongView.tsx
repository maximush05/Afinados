import { ArrowLeft, Eye, EyeOff, Gauge, MonitorPlay, Pencil, Type } from 'lucide-react';
import { useState } from 'react';
import { ChordSheet, Transposer } from '../components/ChordSheet';
import { Card, Empty } from '../components/ui';
import { canEditSongs } from '../lib/roles';
import { displayKey } from '../lib/chords';
import { goBack, href } from '../lib/router';
import { useApp } from '../store/AppStore';

export default function SongView({ songId }: { songId: string }) {
  const { data, roles } = useApp();
  const song = data.songs.find((s) => s.id === songId);
  const [t, setT] = useState(0);
  const [chords, setChords] = useState(true);
  const [size, setSize] = useState<'md' | 'lg' | 'xl'>('md');
  if (!song) return <Empty icon={<Pencil size={28} />} title="Canción no encontrada" action={<a href={href('repertorio')} className="btn-ghost">Volver</a>} />;
  const n = data.settings.notation;

  return (
    <>
      <button className="mb-4 flex items-center gap-1 text-sm text-slate-400 hover:text-white" onClick={() => goBack(['repertorio'])}>
        <ArrowLeft size={16} /> Repertorio
      </button>
      <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold sm:text-3xl">{song.title}</h1>
          <p className="text-slate-400">{song.artist}</p>
          <p className="mt-2 flex flex-wrap items-center gap-3 text-sm text-slate-300">
            <span>
              Tono original <strong className="font-mono text-guitarra">{displayKey(song.key, n)}</strong>
            </span>
            <span className="flex items-center gap-1">
              <Gauge size={14} className="text-piano" /> {song.bpm} BPM
            </span>
            <span>{song.timeSignature}</span>
          </p>
        </div>
        <div className="flex gap-2">
          {canEditSongs(roles) && (
            <a href={href('cancion', song.id, 'editar')} className="icon-btn" aria-label="Editar canción">
              <Pencil size={17} />
            </a>
          )}
          <a href={href('presentar', 'cancion', song.id)} className="btn-primary">
            <MonitorPlay size={16} /> Presentar
          </a>
        </div>
      </div>

      <div className="sticky top-[65px] z-20 -mx-4 mb-4 flex flex-wrap items-center gap-2 border-y border-white/5 bg-ink/80 px-4 py-2 backdrop-blur-xl sm:mx-0 sm:rounded-2xl sm:border lg:top-4">
        <Transposer value={t} onChange={setT} songKey={song.key} notation={n} />
        <button className="icon-btn" onClick={() => setChords(!chords)} aria-label={chords ? 'Ocultar acordes' : 'Mostrar acordes'} title="Acordes">
          {chords ? <Eye size={17} /> : <EyeOff size={17} />}
        </button>
        <button className="icon-btn" onClick={() => setSize(size === 'md' ? 'lg' : size === 'lg' ? 'xl' : 'md')} aria-label="Tamaño de texto" title="Tamaño">
          <Type size={17} />
        </button>
        {t !== 0 && (
          <button className="text-xs text-slate-400 underline" onClick={() => setT(0)}>
            Volver al original
          </button>
        )}
      </div>

      <Card className="overflow-x-auto p-5 sm:p-7">
        <ChordSheet content={song.content} songKey={song.key} transpose={t} notation={n} showChords={chords} size={size} />
      </Card>
    </>
  );
}
