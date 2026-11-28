import { AnimatePresence, m } from 'framer-motion';
import { ChevronLeft, ChevronRight, Maximize, Mic2, MonitorPlay, Music, X, Projector } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ChordSheet, Transposer } from '../components/ChordSheet';
import { defaultView, type PresentationView } from '../lib/roles';
import { toSlides } from '../lib/chords';
import { formatDateShort } from '../lib/dates';
import { goBack } from '../lib/router';
import { useApp } from '../store/AppStore';

const VIEWS: { id: PresentationView; label: string; icon: typeof Music; color: string }[] = [
  { id: 'musicos', label: 'Músicos', icon: Music, color: '#10B981' },
  { id: 'coro', label: 'Coro', icon: Mic2, color: '#00F0FF' },
  { id: 'proyeccion', label: 'Proyección', icon: Projector, color: '#3B82F6' },
];

export default function Presentation({ kind, id }: { kind: 'song' | 'occurrence'; id?: string }) {
  const { data, getAssignment, getOccurrence, roles } = useApp();
  const occ = kind === 'occurrence' && id ? getOccurrence(id) : undefined;

  const items = useMemo(() => {
    if (kind === 'song') {
      const s = data.songs.find((x) => x.id === id);
      return s ? [{ song: s, transpose: 0 }] : [];
    }
    const a = id ? getAssignment(id) : undefined;
    return (a?.setlist ?? [])
      .map((i) => ({ song: data.songs.find((s) => s.id === i.songId)!, transpose: i.transpose }))
      .filter((x) => x.song);
  }, [kind, id, data.songs, getAssignment]);

  const [view, setView] = useState<PresentationView>(() => defaultView(roles));
  const [idx, setIdx] = useState(0);
  const [slide, setSlide] = useState(0);
  const [offsets, setOffsets] = useState<Record<number, number>>({});
  const [chrome, setChrome] = useState(true);
  const hideTimer = useRef<number>();
  const touch = useRef<number | null>(null);
  const scroller = useRef<HTMLDivElement>(null);

  const cur = items[idx];
  const slides = useMemo(() => (cur ? toSlides(cur.song.content) : []), [cur]);
  const transpose = cur ? cur.transpose + (offsets[idx] ?? 0) : 0;

  const next = useCallback(() => {
    if (view === 'proyeccion' && slide < slides.length - 1) return setSlide((s) => s + 1);
    if (idx < items.length - 1) {
      setIdx((i) => i + 1);
      setSlide(0);
    }
  }, [view, slide, slides.length, idx, items.length]);

  const prev = useCallback(() => {
    if (view === 'proyeccion' && slide > 0) return setSlide((s) => s - 1);
    if (idx > 0) {
      const ni = idx - 1;
      setIdx(ni);
      setSlide(view === 'proyeccion' ? Math.max(0, toSlides(items[ni].song.content).length - 1) : 0);
    }
  }, [view, slide, idx, items]);

  const poke = useCallback(() => {
    setChrome(true);
    window.clearTimeout(hideTimer.current);
    if (view === 'proyeccion') hideTimer.current = window.setTimeout(() => setChrome(false), 2500);
  }, [view]);

  useEffect(() => {
    poke();
    return () => window.clearTimeout(hideTimer.current);
  }, [poke]);

  useEffect(() => {
    scroller.current?.scrollTo({ top: 0 });
  }, [idx]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowRight', 'PageDown', ' '].includes(e.key)) {
        e.preventDefault();
        next();
      } else if (['ArrowLeft', 'PageUp'].includes(e.key)) {
        e.preventDefault();
        prev();
      } else if (e.key === 'Escape' && !document.fullscreenElement) goBack(['inicio']);
      poke();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [next, prev, poke]);

  const fullscreen = () => (document.fullscreenElement ? document.exitFullscreen() : document.documentElement.requestFullscreen?.()).catch?.(() => {});
  const n = data.settings.notation;

  return (
    <div
      className="fixed inset-0 z-50 flex select-none flex-col bg-black text-white"
      onMouseMove={poke}
      onTouchStart={(e) => {
        touch.current = e.touches[0].clientX;
        poke();
      }}
      onTouchEnd={(e) => {
        if (touch.current === null) return;
        const dx = e.changedTouches[0].clientX - touch.current;
        if (Math.abs(dx) > 60) (dx < 0 ? next : prev)();
        touch.current = null;
      }}
    >
      {/* Barra superior */}
      <m.div animate={{ opacity: chrome ? 1 : 0, y: chrome ? 0 : -10 }} className={`flex items-center gap-2 border-b border-white/10 bg-black/90 px-3 py-2.5 ${chrome ? '' : 'pointer-events-none'}`}>
        <button className="icon-btn border-white/15" onClick={() => goBack(['inicio'])} aria-label="Salir del Modo Presentación">
          <X size={20} />
        </button>
        <div className="min-w-0 flex-1 px-1">
          <p className="truncate text-sm font-semibold">{occ ? occ.name : 'Presentación'}</p>
          <p className="truncate text-[11px] text-slate-400">{occ ? `${formatDateShort(occ.date)} · ${occ.time} h` : cur?.song.title}</p>
        </div>
        <div className="flex rounded-xl border border-white/15 p-0.5" role="radiogroup" aria-label="Vista">
          {VIEWS.map((v) => (
            <button
              key={v.id}
              role="radio"
              aria-checked={view === v.id}
              onClick={() => {
                setView(v.id);
                setSlide(0);
              }}
              className="flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-semibold transition"
              style={view === v.id ? { background: v.color, color: '#000' } : { color: '#cbd5e1' }}
            >
              <v.icon size={14} />
              <span className="hidden sm:inline">{v.label}</span>
            </button>
          ))}
        </div>
        <button className="icon-btn hidden border-white/15 sm:inline-flex" onClick={fullscreen} aria-label="Pantalla completa">
          <Maximize size={18} />
        </button>
      </m.div>

      {/* Contenido */}
      <div ref={scroller} className="relative flex-1 overflow-y-auto">
        {!cur ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 p-6 text-center text-slate-400">
            <MonitorPlay size={40} />
            <p className="text-lg">Esta fecha todavía no tiene lista de canciones.</p>
            <p className="text-sm">El Director puede armarla desde el detalle del servicio.</p>
          </div>
        ) : (
          <AnimatePresence mode="wait">
            {view === 'proyeccion' ? (
              <m.div
                key={`p-${idx}-${slide}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.35 }}
                className="flex min-h-full flex-col items-center justify-center px-6 py-10 text-center"
              >
                {slides[slide]?.lines.map((l, i) => (
                  <p key={i} className="font-display text-[clamp(1.75rem,5.5vw,4.5rem)] font-semibold leading-[1.2] text-white">
                    {l}
                  </p>
                ))}
              </m.div>
            ) : (
              <m.div
                key={`s-${idx}-${view}`}
                initial={{ opacity: 0, x: 30 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -30 }}
                transition={{ duration: 0.22 }}
                className={`mx-auto max-w-4xl px-5 py-6 sm:px-10 ${view === 'coro' ? 'text-center' : ''}`}
              >
                <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
                  <div className={view === 'coro' ? 'w-full' : ''}>
                    <p className="text-xs font-semibold uppercase tracking-[0.25em] text-slate-500">
                      {idx + 1} / {items.length}
                    </p>
                    <h1 className="text-3xl font-bold sm:text-5xl">{cur.song.title}</h1>
                    {view === 'musicos' && (
                      <p className="mt-1 text-slate-400">
                        {cur.song.bpm} BPM · {cur.song.timeSignature}
                      </p>
                    )}
                  </div>
                  {view === 'musicos' && <Transposer value={transpose} onChange={(v) => setOffsets({ ...offsets, [idx]: v - cur.transpose })} songKey={cur.song.key} notation={n} />}
                </div>
                <ChordSheet
                  content={cur.song.content}
                  songKey={cur.song.key}
                  transpose={transpose}
                  notation={n}
                  showChords={view === 'musicos'}
                  size="xl"
                  chordColor="#FACC15"
                />
                <div className="h-24" />
              </m.div>
            )}
          </AnimatePresence>
        )}
      </div>

      {/* Barra inferior */}
      {items.length > 0 && (
        <m.div
          animate={{ opacity: chrome ? 1 : 0, y: chrome ? 0 : 10 }}
          className={`safe-bottom flex items-center gap-3 border-t border-white/10 bg-black/90 px-3 pt-3 ${chrome ? '' : 'pointer-events-none'}`}
        >
          <button className="icon-btn h-12 w-12 border-white/15" onClick={prev} disabled={idx === 0 && slide === 0} aria-label="Anterior">
            <ChevronLeft size={24} />
          </button>
          <div className="no-scrollbar flex flex-1 gap-1.5 overflow-x-auto">
            {items.map((it, i) => (
              <button
                key={i}
                onClick={() => {
                  setIdx(i);
                  setSlide(0);
                }}
                className={`shrink-0 rounded-lg px-3 py-2 text-xs font-semibold transition ${i === idx ? 'bg-white text-black' : 'bg-white/10 text-slate-300 hover:bg-white/20'}`}
              >
                {i + 1}. {it.song.title}
              </button>
            ))}
          </div>
          {view === 'proyeccion' && slides.length > 0 && (
            <span className="hidden font-mono text-xs text-slate-400 sm:block">
              {slides[slide]?.section || '—'} {slide + 1}/{slides.length}
            </span>
          )}
          <button
            className="icon-btn h-12 w-12 border-white/15"
            onClick={next}
            disabled={idx === items.length - 1 && (view !== 'proyeccion' || slide >= slides.length - 1)}
            aria-label="Siguiente"
          >
            <ChevronRight size={24} />
          </button>
        </m.div>
      )}
    </div>
  );
}
