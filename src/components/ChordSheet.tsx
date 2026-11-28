import { memo, useMemo } from 'react';
import type { Notation } from '../types';
import { keyUsesFlats, parseSong, transposeChord, transposeKey } from '../lib/chords';

interface Props {
  content: string;
  songKey: string;
  transpose: number;
  notation: Notation;
  showChords?: boolean;
  size?: 'md' | 'lg' | 'xl';
  chordColor?: string;
}

const SIZES = {
  md: { lyric: 'text-base', chord: 'text-sm', section: 'text-xs' },
  lg: { lyric: 'text-xl', chord: 'text-lg', section: 'text-sm' },
  xl: { lyric: 'text-2xl sm:text-3xl', chord: 'text-xl sm:text-2xl', section: 'text-base' },
};

/** Renderiza letra + acordes alineados. Memoizado: solo recalcula al cambiar tono o contenido. */
export const ChordSheet = memo(function ChordSheet({ content, songKey, transpose, notation, showChords = true, size = 'md', chordColor = '#10B981' }: Props) {
  const lines = useMemo(() => parseSong(content), [content]);
  const flats = keyUsesFlats(transposeKey(songKey, transpose));
  const sz = SIZES[size];

  return (
    <div className="font-sans leading-snug">
      {lines.map((l, i) => {
        if (l.type === 'empty') return <div key={i} className="h-3" />;
        if (l.type === 'section')
          return (
            <p key={i} className={`mb-1 mt-5 font-display font-bold uppercase tracking-[0.2em] text-slate-500 first:mt-0 ${sz.section}`}>
              {l.name}
            </p>
          );
        if (!showChords) return l.lyric ? <p key={i} className={`${sz.lyric} text-slate-100`}>{l.lyric}</p> : null;
        return (
          <div key={i} className="flex flex-wrap items-end">
            {l.segments.flatMap((s, j) =>
              // Cada palabra es un bloque propio: el acorde queda pegado a su primera palabra y la línea corta por palabra.
              (s.text ? s.text.split(/(?<=\s)/) : ['']).map((word, w) => (
                <span key={`${j}-${w}`} className="inline-flex flex-col">
                  {l.hasChords && (
                    <span className={`font-mono font-bold ${sz.chord} min-h-[1.4em] pr-2`} style={{ color: chordColor, textShadow: `0 0 12px ${chordColor}55` }}>
                      {w === 0 && s.chord ? transposeChord(s.chord, transpose, { flats, notation }) : ' '}
                    </span>
                  )}
                  <span className={`${sz.lyric} whitespace-pre text-slate-100`}>{word || (s.chord ? ' ' : '')}</span>
                </span>
              )),
            )}
          </div>
        );
      })}
    </div>
  );
});

export function Transposer({ value, onChange, songKey, notation }: { value: number; onChange: (n: number) => void; songKey: string; notation: Notation }) {
  const k = transposeKey(songKey, value);
  const label = notation === 'latina' ? transposeChord(k, 0, { notation }) : k;
  return (
    <div className="inline-flex items-center gap-1 rounded-2xl border border-white/10 bg-white/[0.04] p-1">
      <button className="flex h-10 w-10 items-center justify-center rounded-xl font-mono text-xl hover:bg-white/10" onClick={() => onChange(value - 1)} aria-label="Bajar un semitono">
        −
      </button>
      <div className="min-w-[72px] text-center">
        <p className="font-mono text-lg font-bold text-guitarra">{label}</p>
        <p className="text-[10px] text-slate-500">{value === 0 ? 'Original' : `${value > 0 ? '+' : ''}${value} st`}</p>
      </div>
      <button className="flex h-10 w-10 items-center justify-center rounded-xl font-mono text-xl hover:bg-white/10" onClick={() => onChange(value + 1)} aria-label="Subir un semitono">
        +
      </button>
    </div>
  );
}
