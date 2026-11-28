import { m } from 'framer-motion';
import { AudioWaveform, BookOpen, GraduationCap, Lock, Sparkles } from 'lucide-react';
import { Card, PageHeader, stagger } from '../components/ui';
import { COURSES } from '../data/courses';

export default function Course() {
  return (
    <>
      <PageHeader title="Curso Base" subtitle="Vista previa · la Academia llega con el Bloque 2" icon={<GraduationCap className="text-piano" />} />

      <Card className="relative mb-6 overflow-hidden p-5" glow="#A855F7">
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center gap-1 pr-6 opacity-40" aria-hidden>
          {[16, 30, 48, 22, 40, 60, 34, 18, 44, 26].map((h, i) => (
            <span key={i} className="w-1.5 animate-eq rounded-full" style={{ height: h, background: ['#00F0FF', '#A855F7', '#FF3B5C', '#FACC15', '#10B981'][i % 5], animationDelay: `${i * 0.1}s` }} />
          ))}
        </div>
        <div className="relative max-w-lg">
          <span className="mb-2 inline-flex items-center gap-1.5 rounded-full bg-bajo/15 px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider text-bajo">
            <Sparkles size={12} /> Próximamente · Estudio IA
          </span>
          <h2 className="text-xl font-bold">Aprendé con tu propia banda</h2>
          <p className="mt-1 text-sm text-slate-400">
            Separación en 6 stems, secciones que podés ver y escuchar por separado, mashups a tempo y visualizadores en tiempo real. Cada lección práctica se abre en el Estudio con la mezcla
            justa para tu instrumento.
          </p>
        </div>
      </Card>

      <m.div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3" variants={stagger.container} initial="hidden" animate="show">
        {COURSES.map((c) => (
          <m.div key={c.id} variants={stagger.item} whileHover={{ y: -3 }} className="glass relative flex flex-col overflow-hidden p-5" style={{ boxShadow: `0 0 0 1px ${c.color}22, 0 24px 60px -36px ${c.color}` }}>
            <div className="pointer-events-none absolute -right-8 -top-8 h-28 w-28 rounded-full opacity-25 blur-2xl" style={{ background: c.color }} />
            <div className="mb-3 flex items-center justify-between">
              <span className="flex h-12 w-12 items-center justify-center rounded-2xl text-2xl" style={{ background: c.color + '1c', boxShadow: `0 0 22px -8px ${c.color}` }}>
                {c.emoji}
              </span>
              <span className="flex items-center gap-1 rounded-full bg-white/5 px-2 py-1 text-[10px] font-semibold text-slate-400">
                <Lock size={10} /> Bloque 2
              </span>
            </div>
            <h3 className="text-lg font-bold" style={{ color: c.color }}>
              {c.instrument}
            </h3>
            <p className="text-sm text-slate-400">{c.tagline}</p>
            <ul className="mt-4 space-y-1.5 text-sm">
              {c.modules.map((mod, i) => (
                <li key={mod} className="flex items-center gap-2 text-slate-300">
                  <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md font-mono text-[10px]" style={{ background: c.color + '1a', color: c.color }}>
                    {i + 1}
                  </span>
                  {mod}
                </li>
              ))}
            </ul>
            <div className="mt-auto pt-4">
              <div className="mb-3 h-1.5 overflow-hidden rounded-full bg-white/5">
                <div className="h-full w-0 rounded-full" style={{ background: c.color }} />
              </div>
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span className="flex items-center gap-1">
                  <BookOpen size={12} /> {c.lessons} lecciones
                </span>
                <span className="flex items-center gap-1" style={{ color: c.color }}>
                  <AudioWaveform size={12} /> Estudio IA
                </span>
              </div>
              <p className="mt-2 text-[11px] text-slate-500">{c.studio}</p>
            </div>
          </m.div>
        ))}
      </m.div>
    </>
  );
}
