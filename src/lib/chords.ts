import type { Notation } from '../types';

// Parser ChordPro simplificado: "[G]Texto [D/F#]más texto", secciones "{Coro}".

const SHARPS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
const FLATS = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'];
const LATIN: Record<string, string> = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' };
const FLAT_KEYS = new Set(['F', 'Bb', 'Eb', 'Ab', 'Db', 'Gb', 'Dm', 'Gm', 'Cm', 'Fm', 'Bbm', 'Ebm']);

const NOTE_RE = /^([A-G])([#b]?)(.*)$/;

const noteIndex = (n: string) => {
  const i = SHARPS.indexOf(n);
  return i >= 0 ? i : FLATS.indexOf(n);
};

function transposeNote(note: string, steps: number, flats: boolean) {
  const idx = noteIndex(note);
  if (idx < 0) return note;
  const ni = (((idx + steps) % 12) + 12) % 12;
  return (flats ? FLATS : SHARPS)[ni];
}

const toLatin = (note: string) => LATIN[note[0]] + note.slice(1);

export function transposeChord(chord: string, steps: number, opts: { flats?: boolean; notation?: Notation } = {}): string {
  const [main, bass] = chord.split('/');
  const render = (part: string) => {
    const m = part.match(NOTE_RE);
    if (!m) return part;
    let root = transposeNote(m[1] + m[2], steps, !!opts.flats);
    if (opts.notation === 'latina') root = toLatin(root);
    return root + m[3];
  };
  return bass ? `${render(main)}/${render(bass)}` : render(main);
}

/** Tonalidad resultante tras transponer (para decidir # o b). */
export function transposeKey(key: string, steps: number): string {
  const m = key.match(NOTE_RE);
  if (!m) return key;
  const minor = m[3].startsWith('m');
  const sharp = transposeNote(m[1] + m[2], steps, false);
  const flat = transposeNote(m[1] + m[2], steps, true);
  const candFlat = flat + (minor ? 'm' : '');
  return FLAT_KEYS.has(candFlat) ? candFlat : sharp + (minor ? 'm' : '');
}

export const keyUsesFlats = (key: string) => FLAT_KEYS.has(key) || /b/.test(key.slice(1, 2));

export const displayKey = (key: string, notation: Notation) => (notation === 'latina' ? transposeChord(key, 0, { notation }) : key);

export interface Segment {
  chord: string | null;
  text: string;
}

export type ParsedLine =
  | { type: 'section'; name: string }
  | { type: 'line'; segments: Segment[]; hasChords: boolean; lyric: string }
  | { type: 'empty' };

export function parseLine(raw: string): ParsedLine {
  const line = raw.trimEnd();
  if (!line.trim()) return { type: 'empty' };
  const sec = line.trim().match(/^\{(.+)\}$/);
  if (sec) return { type: 'section', name: sec[1].trim() };
  const segments: Segment[] = [];
  const re = /\[([^\]]+)\]/g;
  let last = 0;
  let m: RegExpExecArray | null;
  let pending: string | null = null;
  while ((m = re.exec(line))) {
    const text = line.slice(last, m.index);
    if (text || pending !== null) segments.push({ chord: pending, text });
    pending = m[1];
    last = m.index + m[0].length;
  }
  const tail = line.slice(last);
  if (tail || pending !== null) segments.push({ chord: pending, text: tail });
  const lyric = segments.map((s) => s.text).join('').replace(/\s+/g, ' ').trim();
  return { type: 'line', segments, hasChords: segments.some((s) => s.chord), lyric };
}

export const parseSong = (content: string) => content.split('\n').map(parseLine);

export interface Slide {
  section: string;
  lines: string[];
}

/** Divide una canción en diapositivas (una por sección) para la vista Proyección. */
export function toSlides(content: string): Slide[] {
  const slides: Slide[] = [];
  let cur: Slide = { section: '', lines: [] };
  for (const p of parseSong(content)) {
    if (p.type === 'section') {
      if (cur.lines.length) slides.push(cur);
      cur = { section: p.name, lines: [] };
    } else if (p.type === 'line' && p.lyric) {
      cur.lines.push(p.lyric);
    }
  }
  if (cur.lines.length) slides.push(cur);
  return slides;
}
