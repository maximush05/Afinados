import { m } from 'framer-motion';
import { CalendarDays, ChevronLeft, ChevronRight, Pause, Pencil, Play, Plus, Repeat2, Settings2, Sparkles, Trash2, Wand2, AlertTriangle, RotateCcw, Star } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { FixedService, SpecialEvent } from '../types';
import { OccurrenceRow } from '../components/OccurrenceCard';
import { EventModal, FixedModal } from '../components/CalendarModals';
import { Avatar } from '../components/Avatar';
import { Card, Empty, PageHeader, Tabs, stagger } from '../components/ui';
import { MONTHS, WEEKDAYS, WEEKDAYS_SHORT, addDays, formatDate, formatDateShort, monthGrid, todayISO } from '../lib/dates';
import { SLOTS, canManage, canSchedule } from '../lib/roles';
import { buildStats, getStat, unavailabilityFor } from '../lib/equity';
import { href, navigate } from '../lib/router';
import { useApp } from '../store/AppStore';

type Tab = 'calendario' | 'cronograma' | 'fijos';

export default function Services({ tab }: { tab?: string }) {
  const { roles } = useApp();
  const current = (['calendario', 'cronograma', 'fijos'].includes(tab ?? '') ? tab : 'calendario') as Tab;
  const admin = canManage(roles);

  return (
    <>
      <PageHeader title="Servicios" subtitle="Fijos, excepciones de un día y eventos especiales" icon={<CalendarDays className="text-bajo" />} />
      <Tabs
        value={current}
        onChange={(t) => navigate('servicios', t)}
        tabs={[
          { id: 'calendario', label: 'Calendario', icon: <CalendarDays size={16} /> },
          { id: 'cronograma', label: 'Cronograma equitativo', icon: <Repeat2 size={16} /> },
          { id: 'fijos', label: 'Fijos y eventos', icon: <Settings2 size={16} />, hidden: !admin },
        ]}
      />
      {current === 'calendario' && <CalendarTab />}
      {current === 'cronograma' && <ScheduleTab />}
      {current === 'fijos' && admin && <FixedTab />}
    </>
  );
}

// ---------------- Calendario ----------------
function CalendarTab() {
  const { occurrencesBetween, roles } = useApp();
  const t = todayISO();
  const [ym, setYm] = useState({ y: Number(t.slice(0, 4)), m: Number(t.slice(5, 7)) - 1 });
  const [selected, setSelected] = useState<string | null>(null);
  const [eventDate, setEventDate] = useState<string | null>(null);
  const admin = canManage(roles);

  const from = `${ym.y}-${String(ym.m + 1).padStart(2, '0')}-01`;
  const to = addDays(`${ym.m === 11 ? ym.y + 1 : ym.y}-${String(((ym.m + 1) % 12) + 1).padStart(2, '0')}-01`, -1);
  const occs = useMemo(() => occurrencesBetween(from, to), [occurrencesBetween, from, to]);
  const grid = monthGrid(ym.y, ym.m);
  const shift = (d: number) => {
    const mm = ym.m + d;
    setYm({ y: ym.y + Math.floor(mm / 12), m: ((mm % 12) + 12) % 12 });
    setSelected(null);
  };
  const fromToday = occs.filter((o) => o.date >= t);
  const list = selected ? occs.filter((o) => o.date === selected) : fromToday.length ? fromToday : occs;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card className="h-fit">
        <div className="mb-3 flex items-center justify-between">
          <button className="icon-btn" onClick={() => shift(-1)} aria-label="Mes anterior">
            <ChevronLeft size={18} />
          </button>
          <h2 className="font-display text-lg font-semibold">
            {MONTHS[ym.m]} {ym.y}
          </h2>
          <button className="icon-btn" onClick={() => shift(1)} aria-label="Mes siguiente">
            <ChevronRight size={18} />
          </button>
        </div>
        <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-medium text-slate-500">
          {[1, 2, 3, 4, 5, 6, 0].map((d) => (
            <span key={d}>{WEEKDAYS_SHORT[d]}</span>
          ))}
        </div>
        <div className="mt-1 grid grid-cols-7 gap-1">
          {grid.flat().map((d, i) => {
            if (!d) return <span key={i} />;
            const dayOccs = occs.filter((o) => o.date === d);
            const isSel = selected === d;
            const isToday = d === t;
            return (
              <button
                key={d}
                onClick={() => setSelected(isSel ? null : d)}
                className={`relative flex aspect-square flex-col items-center justify-center rounded-xl text-sm transition ${
                  isSel ? 'bg-voz/15 text-white ring-1 ring-voz/60' : dayOccs.length ? 'bg-white/[0.05] hover:bg-white/[0.09]' : 'text-slate-400 hover:bg-white/[0.04]'
                } ${d < t ? 'opacity-50' : ''}`}
                aria-label={`${formatDate(d)}${dayOccs.length ? `, ${dayOccs.length} servicio(s)` : ''}`}
              >
                <span className={isToday ? 'font-bold text-voz' : ''}>{Number(d.slice(8))}</span>
                <span className="mt-0.5 flex h-1.5 gap-0.5">
                  {dayOccs.map((o) => (
                    <span
                      key={o.key}
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ background: o.cancelled ? '#475569' : o.color, boxShadow: `0 0 6px ${o.color}` }}
                    />
                  ))}
                </span>
                {dayOccs.some((o) => o.isException || o.source === 'evento') && <Sparkles size={8} className="absolute right-1 top-1 text-piano" />}
              </button>
            );
          })}
        </div>
        <div className="mt-4 flex flex-wrap gap-3 text-[11px] text-slate-400">
          <span className="flex items-center gap-1">
            <span className="h-2 w-2 rounded-full bg-bajo" /> Servicio fijo
          </span>
          <span className="flex items-center gap-1">
            <Sparkles size={10} className="text-piano" /> Excepción o evento
          </span>
        </div>
      </Card>

      <div>
        <div className="mb-3 flex items-center justify-between gap-2">
          <h3 className="font-semibold">{selected ? formatDateShort(selected) : fromToday.length && fromToday.length < occs.length ? `Próximas de ${MONTHS[ym.m].toLowerCase()}` : `Fechas de ${MONTHS[ym.m].toLowerCase()}`}</h3>
          {admin && (
            <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setEventDate(selected ?? addDays(t, 7))}>
              <Plus size={14} /> Evento especial
            </button>
          )}
        </div>
        <m.div className="grid gap-2.5" variants={stagger.container} initial="hidden" animate="show" key={`${ym.y}-${ym.m}-${selected}`}>
          {list.map((o) => (
            <m.div key={o.key} variants={stagger.item}>
              <OccurrenceRow occ={o} />
            </m.div>
          ))}
          {list.length === 0 && (
            <Empty icon={<CalendarDays size={28} />} title="Sin servicios en esta fecha" text={admin ? 'Podés crear un evento especial para este día.' : undefined} />
          )}
        </m.div>
      </div>
      <EventModal open={!!eventDate} date={eventDate ?? undefined} onClose={() => setEventDate(null)} />
    </div>
  );
}

// ---------------- Cronograma ----------------
function ScheduleTab() {
  const { upcoming, data, getAssignment, suggest, actions, roles, occurrenceDate } = useApp();
  const can = canSchedule(roles);
  const next = upcoming.slice(0, 8);
  const stats = useMemo(() => buildStats(data.assignments, occurrenceDate, undefined, data.soundTeams), [data.assignments, occurrenceDate, data.soundTeams]);


  const ranking = data.members
    .filter((mem) => SLOTS.some((s) => mem.roles.includes(s.role)))
    .map((mem) => {
      const total = SLOTS.reduce((acc, s) => acc + getStat(stats, s.slot, mem.id).count, 0);
      return { mem, total };
    })
    .sort((a, b) => b.total - a.total);
  const max = Math.max(1, ...ranking.map((r) => r.total));

  return (
    <div className="space-y-6">
      <Card glow="#A855F7">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h3 className="flex items-center gap-2 font-semibold">
              <Wand2 size={18} className="text-bajo" /> Rotación equitativa
            </h3>
            <p className="mt-1 text-sm text-slate-400">
              Rota músicos, <strong className="text-tech">Sonido (Titular + Auxiliar en bloque)</strong> y <strong className="text-tech">Proyección</strong> según quién cubrió menos veces. Respeta
              indisponibilidades y es 100 % editable.
            </p>
          </div>
          {can && (
            <button className="btn-primary shrink-0" onClick={() => actions.fillLineups(next)}>
              <Wand2 size={16} /> Completar fechas vacías
            </button>
          )}
        </div>
      </Card>

      <div className="space-y-3">
        {next.map((o) => {
          const a = getAssignment(o.key);
          const l = a?.lineup;
          return (
            <Card key={o.key} className="p-0">
              <div className="flex items-center justify-between gap-2 border-b border-white/5 px-4 py-3">
                <a href={href('servicio', o.key)} className="min-w-0">
                  <p className="truncate font-semibold">{o.name}</p>
                  <p className="text-xs text-slate-400">
                    {formatDateShort(o.date)} · {o.time} h · Ensayo {o.rehearsalDate ? formatDateShort(o.rehearsalDate) : '—'} {o.rehearsalTime}
                  </p>
                </a>
                {can && (
                  <button className="btn-ghost shrink-0 px-3 py-2 text-xs" onClick={() => actions.setLineup(o.key, suggest(o), 'Equipo sugerido')}>
                    <Wand2 size={14} /> Sugerir
                  </button>
                )}
              </div>
              <div className="no-scrollbar flex gap-2 overflow-x-auto px-4 py-3">
                {SLOTS.map((s) => {
                  const ids = s.slot === 'coro' ? l?.coro ?? [] : l?.[s.slot] ? [l[s.slot] as string] : [];
                  return (
                    <div key={s.slot} className="min-w-[96px] shrink-0 rounded-xl border px-2.5 py-2" style={{ borderColor: s.color + '33', background: s.color + '0a' }}>
                      <p className="text-[10px] font-semibold uppercase tracking-wide" style={{ color: s.color }}>
                        {s.label}
                      </p>
                      {ids.length === 0 && <p className="mt-1 text-xs text-slate-500">—</p>}
                      {ids.map((id) => {
                        const mem = data.members.find((x) => x.id === id);
                        const un = unavailabilityFor(id, o.key, data.unavailabilities);
                        return (
                          <p key={id} className={`mt-1 flex items-center gap-1 truncate text-xs ${un ? 'text-bateria' : ''}`}>
                            {un && <AlertTriangle size={11} />}
                            {mem?.name.split(' ')[0] ?? '?'}
                          </p>
                        );
                      })}
                    </div>
                  );
                })}
              </div>
            </Card>
          );
        })}
      </div>

      <Card>
        <h3 className="mb-3 font-semibold">Veces que cubrió cada integrante</h3>
        <div className="space-y-2">
          {ranking.map(({ mem, total }) => (
            <div key={mem.id} className="flex items-center gap-3">
              <Avatar member={mem} size={28} />
              <span className="w-32 truncate text-sm">{mem.name}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-white/5">
                <m.div
                  className="h-full rounded-full"
                  style={{ background: 'linear-gradient(90deg,#00F0FF,#A855F7)' }}
                  initial={{ width: 0 }}
                  animate={{ width: `${(total / max) * 100}%` }}
                  transition={{ duration: 0.6 }}
                />
              </div>
              <span className="w-6 text-right font-mono text-xs text-slate-400">{total}</span>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}

// ---------------- Fijos y eventos (Admin) ----------------
function FixedTab() {
  const { data, actions } = useApp();
  const [editFixed, setEditFixed] = useState<FixedService | 'new' | null>(null);
  const [editEvent, setEditEvent] = useState<SpecialEvent | 'new' | null>(null);
  const t = todayISO();
  const exceptions = data.exceptions.filter((e) => e.date >= t).sort((a, b) => a.date.localeCompare(b.date));
  const events = data.events.filter((e) => e.date >= addDays(t, -30)).sort((a, b) => a.date.localeCompare(b.date));

  return (
    <div className="space-y-8">
      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-semibold">
            <Repeat2 size={18} className="text-bajo" /> Capa 1 · Servicios fijos
          </h3>
          <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setEditFixed('new')}>
            <Plus size={14} /> Nuevo fijo
          </button>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {data.fixed.map((f) => (
            <Card key={f.id} className={`flex items-center gap-3 ${f.active ? '' : 'opacity-60'}`}>
              <span className="h-10 w-1.5 rounded-full" style={{ background: f.color, boxShadow: `0 0 10px ${f.color}` }} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{f.name}</p>
                <p className="text-xs text-slate-400">
                  Cada {WEEKDAYS[f.weekday].toLowerCase()} · {f.time} h · Ensayo {f.rehearsalDaysBefore === 0 ? 'mismo día' : `${f.rehearsalDaysBefore} día(s) antes`} {f.rehearsalTime} h
                </p>
                {!f.active && <p className="mt-0.5 text-xs font-semibold text-piano">Pausado</p>}
              </div>
              <button className="icon-btn h-9 w-9" aria-label={f.active ? 'Pausar' : 'Reanudar'} onClick={() => actions.saveFixed({ ...f, active: !f.active })}>
                {f.active ? <Pause size={15} /> : <Play size={15} />}
              </button>
              <button className="icon-btn h-9 w-9" aria-label="Editar" onClick={() => setEditFixed(f)}>
                <Pencil size={15} />
              </button>
              <button
                className="icon-btn h-9 w-9 text-bateria"
                aria-label="Eliminar"
                onClick={() => confirm(`¿Eliminar "${f.name}"? Se borran también sus excepciones.`) && actions.removeFixed(f.id)}
              >
                <Trash2 size={15} />
              </button>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-3 flex items-center gap-2 font-semibold">
          <Sparkles size={18} className="text-piano" /> Capa 2 · Excepciones de un solo día
        </h3>
        <p className="mb-3 text-sm text-slate-400">Para crear una, abrí cualquier fecha de un servicio fijo y tocá "Cambiar solo esta fecha".</p>
        <div className="grid gap-2.5 md:grid-cols-2">
          {exceptions.map((e) => {
            const f = data.fixed.find((x) => x.id === e.fixedServiceId);
            return (
              <Card key={e.id} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <a href={href('servicio', `f:${e.fixedServiceId}:${e.date}`)} className="block truncate font-semibold hover:text-voz">
                    {e.cancelled ? 'Cancelado' : e.name ?? f?.name}
                  </a>
                  <p className="text-xs text-slate-400">
                    {formatDateShort(e.date)} · en lugar de {f?.name}
                  </p>
                </div>
                <button className="icon-btn h-9 w-9" aria-label="Restaurar servicio fijo" onClick={() => actions.clearException(e.fixedServiceId, e.date)}>
                  <RotateCcw size={15} />
                </button>
              </Card>
            );
          })}
          {exceptions.length === 0 && <p className="text-sm text-slate-500">No hay excepciones próximas.</p>}
        </div>
      </section>

      <section>
        <div className="mb-3 flex items-center justify-between">
          <h3 className="flex items-center gap-2 font-semibold">
            <Star size={18} className="text-piano" /> Capa 3 · Eventos especiales
          </h3>
          <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setEditEvent('new')}>
            <Plus size={14} /> Nuevo evento
          </button>
        </div>
        <div className="grid gap-2.5 md:grid-cols-2">
          {events.map((e) => (
            <Card key={e.id} className="flex items-center gap-3">
              <span className="h-10 w-1.5 rounded-full" style={{ background: e.color }} />
              <div className="min-w-0 flex-1">
                <a href={href('servicio', `e:${e.id}`)} className="block truncate font-semibold hover:text-voz">
                  {e.name}
                </a>
                <p className="text-xs text-slate-400">
                  {formatDateShort(e.date)} · {e.time} h
                </p>
              </div>
              <button className="icon-btn h-9 w-9" aria-label="Editar" onClick={() => setEditEvent(e)}>
                <Pencil size={15} />
              </button>
              <button className="icon-btn h-9 w-9 text-bateria" aria-label="Eliminar" onClick={() => confirm(`¿Eliminar "${e.name}"?`) && actions.removeEvent(e.id)}>
                <Trash2 size={15} />
              </button>
            </Card>
          ))}
          {events.length === 0 && <p className="text-sm text-slate-500">No hay eventos especiales.</p>}
        </div>
      </section>

      <FixedModal open={!!editFixed} onClose={() => setEditFixed(null)} initial={editFixed && editFixed !== 'new' ? editFixed : undefined} />
      <EventModal open={!!editEvent} onClose={() => setEditEvent(null)} initial={editEvent && editEvent !== 'new' ? editEvent : undefined} />
    </div>
  );
}
