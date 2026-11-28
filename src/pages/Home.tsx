import { m } from 'framer-motion';
import { CalendarDays, ChevronRight, Clock, GraduationCap, Library, MonitorPlay, Music, Users, Repeat2 } from 'lucide-react';
import { Avatar } from '../components/Avatar';
import { OccurrenceRow } from '../components/OccurrenceCard';
import { Card, EqBars, stagger } from '../components/ui';
import { formatDateLong, greeting, relativeDay } from '../lib/dates';
import { slotsOf } from '../lib/roles';
import { href } from '../lib/router';
import { useApp } from '../store/AppStore';

export default function Home() {
  const { me, upcoming, getAssignment, data } = useApp();
  if (!me) return null;
  const first = me.name.split(' ')[0];

  const mine = upcoming.find((o) => {
    const a = getAssignment(o.key);
    return a && slotsOf(a.lineup, me.id).length > 0;
  });
  const next = upcoming[0];
  const featured = mine ?? next;
  const fa = featured ? getAssignment(featured.key) : undefined;
  const mySlots = fa ? slotsOf(fa.lineup, me.id) : [];
  const accent = mySlots[0]?.color ?? featured?.color ?? '#00F0FF';
  const setlist = fa?.setlist.map((i) => data.songs.find((s) => s.id === i.songId)).filter(Boolean) ?? [];

  const quick = [
    { label: 'Repertorio', icon: Library, to: href('repertorio'), color: '#10B981' },
    { label: 'Cronograma', icon: Repeat2, to: href('servicios', 'cronograma'), color: '#A855F7' },
    { label: 'Presentación', icon: MonitorPlay, to: featured ? href('presentar', featured.key) : href('repertorio'), color: '#00F0FF' },
    { label: 'Curso Base', icon: GraduationCap, to: href('curso'), color: '#FACC15' },
    { label: 'Calendario', icon: CalendarDays, to: href('servicios'), color: '#3B82F6' },
    { label: 'Equipo', icon: Users, to: href('equipo'), color: '#FF3B5C' },
  ];

  return (
    <m.div variants={stagger.container} initial="hidden" animate="show">
      <m.div variants={stagger.item} className="mb-6 flex items-center gap-4">
        <Avatar member={me} size={56} />
        <div>
          <p className="text-sm text-slate-400">{greeting()},</p>
          <h1 className="text-2xl font-bold sm:text-3xl">
            Hola, {first}. <span className="text-slate-400">¿Cómo estás?</span>
          </h1>
        </div>
      </m.div>

      {featured && (
        <m.a
          variants={stagger.item}
          href={href('servicio', featured.key)}
          className="glass relative mb-6 block overflow-hidden p-5 sm:p-6"
          style={{ boxShadow: `0 0 0 1px ${accent}33, 0 30px 80px -40px ${accent}` }}
        >
          <div className="pointer-events-none absolute -right-16 -top-16 h-56 w-56 rounded-full opacity-30 blur-3xl" style={{ background: accent }} />
          <div className="relative">
            <div className="mb-3 flex items-center justify-between">
              <span className="rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider" style={{ color: accent, background: accent + '1a' }}>
                {mine ? 'Tu próximo servicio' : 'Próximo servicio'}
              </span>
              <EqBars height={18} colors={[accent, accent, accent, accent]} />
            </div>
            <h2 className="text-2xl font-bold sm:text-3xl">{featured.name}</h2>
            <p className="mt-1 text-slate-300">
              {formatDateLong(featured.date)} · {featured.time} h · <span style={{ color: accent }}>{relativeDay(featured.date)}</span>
            </p>
            {featured.rehearsalDate && (
              <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-400">
                <Clock size={14} /> Ensayo: {formatDateLong(featured.rehearsalDate)} · {featured.rehearsalTime} h
              </p>
            )}
            {mySlots.length > 0 ? (
              <p className="mt-4 text-sm">
                Vas como <strong style={{ color: accent }}>{mySlots.map((s) => s.label).join(' + ')}</strong>
              </p>
            ) : (
              <p className="mt-4 text-sm text-slate-400">Todavía no estás asignado/a a ningún servicio próximo.</p>
            )}
            {setlist.length > 0 && (
              <div className="mt-4 flex flex-wrap gap-2">
                {setlist.map((s, i) => (
                  <span key={s!.id} className="flex items-center gap-1.5 rounded-lg bg-white/[0.06] px-2.5 py-1 text-xs">
                    <Music size={11} className="text-slate-400" /> {i + 1}. {s!.title}
                  </span>
                ))}
              </div>
            )}
            <div className="mt-5 flex items-center gap-1 text-sm font-semibold" style={{ color: accent }}>
              Ver detalle <ChevronRight size={16} />
            </div>
          </div>
        </m.a>
      )}

      <m.div variants={stagger.item} className="mb-8 grid grid-cols-3 gap-2.5 sm:grid-cols-6">
        {quick.map((q) => (
          <a key={q.label} href={q.to} className="glass flex flex-col items-center gap-2 px-2 py-4 text-center transition hover:bg-white/[0.08] active:scale-95">
            <span className="flex h-11 w-11 items-center justify-center rounded-xl" style={{ color: q.color, background: q.color + '17', boxShadow: `0 0 20px -8px ${q.color}` }}>
              <q.icon size={20} />
            </span>
            <span className="text-xs font-medium text-slate-200">{q.label}</span>
          </a>
        ))}
      </m.div>

      <m.div variants={stagger.item}>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="text-lg font-semibold">Próximas fechas</h2>
          <a href={href('servicios')} className="text-sm text-voz">
            Ver calendario
          </a>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {upcoming.slice(0, 6).map((o) => (
            <OccurrenceRow key={o.key} occ={o} />
          ))}
        </div>
        {upcoming.length === 0 && (
          <Card>
            <p className="text-sm text-slate-400">No hay servicios próximos. Un Admin puede crearlos en Servicios.</p>
          </Card>
        )}
      </m.div>
    </m.div>
  );
}
