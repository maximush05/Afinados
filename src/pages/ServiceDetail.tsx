import { AlertTriangle, ArrowDown, ArrowLeft, ArrowUp, Ban, CalendarClock, Clock, ListMusic, MonitorPlay, Pencil, Plus, RotateCcw, Trash2, UserX, Users, Wand2, X, Check } from 'lucide-react';
import { useMemo, useState } from 'react';
import type { Lineup, Occurrence, SingleSlot, UnavailabilityScope } from '../types';
import { Avatar } from '../components/Avatar';
import { EventModal, ExceptionModal } from '../components/CalendarModals';
import { Card, Empty, Modal, Tabs } from '../components/ui';
import { formatDateLong, relativeDay } from '../lib/dates';
import { SLOTS, canManage, canSchedule, emptyLineup, lineupMembers, type SlotInfo } from '../lib/roles';
import { buildStats, getStat, scopeLabel, unavailabilityFor } from '../lib/equity';
import { displayKey, transposeKey } from '../lib/chords';
import { goBack, href } from '../lib/router';
import { useApp } from '../store/AppStore';

type Tab = 'equipo' | 'lista' | 'disponibilidad';

export default function ServiceDetail({ occKey }: { occKey: string }) {
  const { getOccurrence, roles, actions, data } = useApp();
  const [tab, setTab] = useState<Tab>('equipo');
  const [exOpen, setExOpen] = useState(false);
  const [evOpen, setEvOpen] = useState(false);
  const occ = getOccurrence(occKey);
  const admin = canManage(roles);

  if (!occ) return <Empty icon={<CalendarClock size={28} />} title="No encontramos ese servicio" action={<a className="btn-ghost" href={href('servicios')}>Volver a Servicios</a>} />;
  const event = occ.source === 'evento' ? data.events.find((e) => e.id === occ.refId) : undefined;

  return (
    <>
      <button className="mb-4 flex items-center gap-1 text-sm text-slate-400 hover:text-white" onClick={() => goBack(['servicios'])}>
        <ArrowLeft size={16} /> Volver
      </button>

      <Card className="relative mb-5 overflow-hidden p-5" glow={occ.color}>
        <div className="pointer-events-none absolute -right-10 -top-10 h-40 w-40 rounded-full opacity-25 blur-3xl" style={{ background: occ.color }} />
        <div className="relative">
          <div className="mb-2 flex flex-wrap gap-1.5">
            <span className="rounded-full px-2 py-0.5 text-[10px] font-bold uppercase" style={{ color: occ.color, background: occ.color + '1a' }}>
              {occ.source === 'evento' ? 'Evento especial' : 'Servicio fijo'}
            </span>
            {occ.isException && !occ.cancelled && <span className="rounded-full bg-piano/15 px-2 py-0.5 text-[10px] font-bold uppercase text-piano">Excepción de un día</span>}
            {occ.cancelled && <span className="rounded-full bg-bateria/15 px-2 py-0.5 text-[10px] font-bold uppercase text-bateria">Cancelado</span>}
          </div>
          <h1 className={`text-2xl font-bold sm:text-3xl ${occ.cancelled ? 'line-through opacity-60' : ''}`}>{occ.name}</h1>
          {occ.isException && occ.baseName !== occ.name && <p className="text-sm text-slate-400">En lugar de: {occ.baseName}</p>}
          <p className="mt-2 flex items-center gap-1.5 text-slate-300">
            <CalendarClock size={15} /> {formatDateLong(occ.date)} · {occ.time} h · {relativeDay(occ.date)}
          </p>
          {occ.rehearsalDate && (
            <p className="mt-1 flex items-center gap-1.5 text-sm text-slate-400">
              <Clock size={14} /> Ensayo: {formatDateLong(occ.rehearsalDate)} · {occ.rehearsalTime} h
            </p>
          )}
          {occ.note && <p className="mt-3 rounded-xl bg-white/[0.04] p-3 text-sm text-slate-300">{occ.note}</p>}

          <div className="mt-4 flex flex-wrap gap-2">
            <a href={href('presentar', occ.key)} className="btn-primary">
              <MonitorPlay size={16} /> Modo Presentación
            </a>
            {admin && occ.source === 'fijo' && (
              <>
                <button className="btn-ghost" onClick={() => setExOpen(true)}>
                  <Pencil size={15} /> Cambiar solo esta fecha
                </button>
                {occ.isException ? (
                  <button className="btn-ghost" onClick={() => actions.clearException(occ.refId, occ.date)}>
                    <RotateCcw size={15} /> Restaurar fijo
                  </button>
                ) : (
                  <button
                    className="btn-danger"
                    onClick={() => confirm('¿Cancelar solo esta fecha?') && actions.saveException({ fixedServiceId: occ.refId, date: occ.date, cancelled: true, note: 'Cancelado' })}
                  >
                    <Ban size={15} /> Cancelar esta fecha
                  </button>
                )}
              </>
            )}
            {admin && event && (
              <>
                <button className="btn-ghost" onClick={() => setEvOpen(true)}>
                  <Pencil size={15} /> Editar evento
                </button>
                <button
                  className="btn-danger"
                  onClick={async () => {
                    if (!confirm(`¿Eliminar "${event.name}"?`)) return;
                    await actions.removeEvent(event.id);
                    goBack(['servicios']);
                  }}
                >
                  <Trash2 size={15} /> Eliminar
                </button>
              </>
            )}
          </div>
        </div>
      </Card>

      <Tabs
        value={tab}
        onChange={setTab}
        tabs={[
          { id: 'equipo', label: 'Equipo', icon: <Users size={16} /> },
          { id: 'lista', label: 'Lista', icon: <ListMusic size={16} /> },
          { id: 'disponibilidad', label: 'Disponibilidad', icon: <UserX size={16} /> },
        ]}
      />
      {tab === 'equipo' && <LineupEditor occ={occ} />}
      {tab === 'lista' && <SetlistEditor occ={occ} />}
      {tab === 'disponibilidad' && <Availability occ={occ} />}

      {occ.source === 'fijo' && <ExceptionModal open={exOpen} onClose={() => setExOpen(false)} occ={occ} />}
      {event && <EventModal open={evOpen} onClose={() => setEvOpen(false)} initial={event} />}
    </>
  );
}

// ---------------- Equipo ----------------
function LineupEditor({ occ }: { occ: Occurrence }) {
  const { getAssignment, data, suggest, actions, roles, occurrenceDate, me } = useApp();
  const can = canSchedule(roles);
  const lineup = getAssignment(occ.key)?.lineup ?? emptyLineup();
  const stats = useMemo(() => buildStats(data.assignments, occurrenceDate, occ.key, data.soundTeams), [data.assignments, occurrenceDate, occ.key, data.soundTeams]);
  const assigned = lineupMembers(lineup);
  const conflicts = assigned.filter((id) => unavailabilityFor(id, occ.key, data.unavailabilities));
  const team = data.soundTeams.find((t) => t.titularId === lineup.sonidoTitular && t.auxiliarId === lineup.sonidoAuxiliar);

  const save = (l: Lineup) => actions.setLineup(occ.key, l);
  const setSlot = (slot: SingleSlot, id: string | null) => save({ ...lineup, [slot]: id });

  return (
    <div className="space-y-4">
      {can && (
        <div className="flex flex-wrap gap-2">
          <button className="btn-primary" onClick={() => actions.setLineup(occ.key, suggest(occ), 'Equipo equitativo sugerido. Podés editarlo.')}>
            <Wand2 size={16} /> Sugerir equipo equitativo
          </button>
          {assigned.length > 0 && (
            <button className="btn-ghost" onClick={() => confirm('¿Vaciar el equipo de esta fecha?') && save(emptyLineup())}>
              <X size={15} /> Vaciar
            </button>
          )}
        </div>
      )}

      {conflicts.length > 0 && (
        <div className="flex items-start gap-2 rounded-2xl border border-bateria/40 bg-bateria/10 p-3 text-sm text-bateria" role="alert">
          <AlertTriangle size={18} className="mt-0.5 shrink-0" />
          <span>
            Hay {conflicts.length} persona(s) asignada(s) que avisaron que no pueden:{' '}
            <strong>{conflicts.map((id) => data.members.find((m) => m.id === id)?.name.split(' ')[0]).join(', ')}</strong>.
          </span>
        </div>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        {SLOTS.filter((s) => s.slot !== 'coro' && !s.slot.startsWith('sonido')).map((s) => (
          <SlotSelect key={s.slot} info={s} value={lineup[s.slot as SingleSlot]} onChange={(id) => setSlot(s.slot as SingleSlot, id)} occKey={occ.key} stats={stats} disabled={!can} lineup={lineup} meId={me?.id} />
        ))}
      </div>

      <CoroPicker occ={occ} lineup={lineup} stats={stats} disabled={!can} onChange={(coro) => save({ ...lineup, coro })} />

      <Card glow="#3B82F6">
        <div className="mb-3 flex items-center justify-between">
          <p className="font-semibold text-tech">Sonido · bloque Titular + Auxiliar</p>
          {team && <span className="rounded-full bg-tech/15 px-2 py-0.5 text-[11px] font-semibold text-tech">{team.name}</span>}
        </div>
        {can && data.soundTeams.length > 0 && (
          <div className="mb-3 flex flex-wrap gap-2">
            {data.soundTeams.map((t) => {
              const on = team?.id === t.id;
              const bad = [t.titularId, t.auxiliarId].some((id) => unavailabilityFor(id, occ.key, data.unavailabilities));
              return (
                <button
                  key={t.id}
                  className={`chip ${on ? 'border-tech/70 bg-tech/15 text-tech' : bad ? 'border-bateria/40 text-bateria' : 'border-white/10 text-slate-300'}`}
                  onClick={() => save({ ...lineup, sonidoTitular: t.titularId, sonidoAuxiliar: t.auxiliarId })}
                >
                  {on && <Check size={12} />}
                  {bad && <AlertTriangle size={12} />}
                  {t.name} · {getStat(stats, 'sonidoBloque', t.id).count} veces
                </button>
              );
            })}
          </div>
        )}
        <div className="grid gap-3 sm:grid-cols-2">
          {SLOTS.filter((s) => s.slot.startsWith('sonido')).map((s) => (
            <SlotSelect key={s.slot} info={s} value={lineup[s.slot as SingleSlot]} onChange={(id) => setSlot(s.slot as SingleSlot, id)} occKey={occ.key} stats={stats} disabled={!can} lineup={lineup} meId={me?.id} bare />
          ))}
        </div>
      </Card>
      {!can && <p className="text-center text-xs text-slate-500">Solo Admin, Moderador o Director pueden editar el equipo.</p>}
    </div>
  );
}

function SlotSelect({
  info, value, onChange, occKey, stats, disabled, lineup, meId, bare,
}: {
  info: SlotInfo; value: string | null; onChange: (id: string | null) => void; occKey: string; stats: ReturnType<typeof buildStats>; disabled: boolean; lineup: Lineup; meId?: string; bare?: boolean;
}) {
  const { data } = useApp();
  const member = data.members.find((m) => m.id === value);
  const un = value ? unavailabilityFor(value, occKey, data.unavailabilities) : null;
  const candidates = data.members.filter((m) => m.roles.includes(info.role));
  const others = lineupMembers(lineup).filter((id) => id !== value);

  return (
    <div
      className={`${bare ? 'rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3' : 'glass p-3'} transition`}
      style={un ? { borderColor: '#FF3B5C', boxShadow: '0 0 0 1px #FF3B5C, 0 0 24px -8px #FF3B5C' } : value === meId && meId ? { boxShadow: `0 0 0 1px ${info.color}66` } : undefined}
    >
      <p className="mb-2 text-[11px] font-bold uppercase tracking-wider" style={{ color: info.color }}>
        {info.label}
      </p>
      <div className="flex items-center gap-2.5">
        <Avatar member={member} size={36} ring={un ? '#FF3B5C' : info.color} />
        <select
          className="input flex-1 py-2"
          value={value ?? ''}
          disabled={disabled}
          onChange={(e) => onChange(e.target.value || null)}
          aria-label={`Asignar ${info.label}`}
        >
          <option value="">— Sin asignar —</option>
          {candidates.map((m) => {
            const u = unavailabilityFor(m.id, occKey, data.unavailabilities);
            const c = getStat(stats, info.slot, m.id).count;
            return (
              <option key={m.id} value={m.id}>
                {m.name} · {c} {c === 1 ? 'vez' : 'veces'}
                {u ? ' ⚠ no disponible' : ''}
                {others.includes(m.id) ? ' · ya en otro puesto' : ''}
              </option>
            );
          })}
        </select>
      </div>
      {un && (
        <p className="mt-2 flex items-center gap-1.5 text-xs font-medium text-bateria">
          <AlertTriangle size={13} /> {scopeLabel[un]}
        </p>
      )}
    </div>
  );
}

function CoroPicker({ occ, lineup, stats, disabled, onChange }: { occ: Occurrence; lineup: Lineup; stats: ReturnType<typeof buildStats>; disabled: boolean; onChange: (ids: string[]) => void }) {
  const { data } = useApp();
  const candidates = data.members.filter((m) => m.roles.includes('coro'));
  return (
    <Card>
      <p className="mb-3 text-[11px] font-bold uppercase tracking-wider text-voz">Coro · {lineup.coro.length} voces</p>
      <div className="flex flex-wrap gap-2">
        {candidates.map((m) => {
          const on = lineup.coro.includes(m.id);
          const un = unavailabilityFor(m.id, occ.key, data.unavailabilities);
          return (
            <button
              key={m.id}
              disabled={disabled}
              onClick={() => onChange(on ? lineup.coro.filter((x) => x !== m.id) : [...lineup.coro, m.id])}
              className={`flex items-center gap-2 rounded-full border py-1 pl-1 pr-3 text-xs transition disabled:cursor-default ${
                on ? (un ? 'border-bateria bg-bateria/15 text-bateria' : 'border-voz/60 bg-voz/10 text-white') : 'border-white/10 text-slate-400 hover:bg-white/5'
              }`}
              title={un ? scopeLabel[un] : undefined}
            >
              <Avatar member={m} size={24} />
              {m.name.split(' ')[0]}
              <span className="font-mono text-[10px] opacity-60">{getStat(stats, 'coro', m.id).count}</span>
              {un && <AlertTriangle size={12} className="text-bateria" />}
            </button>
          );
        })}
      </div>
    </Card>
  );
}

// ---------------- Lista ----------------
function SetlistEditor({ occ }: { occ: Occurrence }) {
  const { getAssignment, data, actions, roles } = useApp();
  const [adding, setAdding] = useState(false);
  const [q, setQ] = useState('');
  const can = canSchedule(roles);
  const setlist = getAssignment(occ.key)?.setlist ?? [];
  const save = (s: typeof setlist) => actions.setSetlist(occ.key, s);
  const move = (i: number, d: number) => {
    const s = [...setlist];
    const [x] = s.splice(i, 1);
    s.splice(i + d, 0, x);
    save(s);
  };
  const n = data.settings.notation;
  const available = data.songs.filter((s) => !setlist.some((i) => i.songId === s.id) && s.title.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-3">
      {setlist.length === 0 && <Empty icon={<ListMusic size={28} />} title="Todavía no hay lista" text={can ? 'Agregá canciones del repertorio.' : 'El Director todavía no armó la lista.'} />}
      {setlist.map((item, i) => {
        const song = data.songs.find((s) => s.id === item.songId);
        if (!song) return null;
        return (
          <Card key={item.songId} className="flex items-center gap-3 p-3">
            <span className="w-6 text-center font-display text-lg font-bold text-slate-500">{i + 1}</span>
            <a href={href('cancion', song.id)} className="min-w-0 flex-1">
              <p className="truncate font-semibold">{song.title}</p>
              <p className="text-xs text-slate-400">
                Tono <strong className="text-guitarra">{displayKey(transposeKey(song.key, item.transpose), n)}</strong>
                {item.transpose !== 0 && <span className="text-slate-500"> (orig. {displayKey(song.key, n)})</span>} · {song.bpm} BPM
              </p>
            </a>
            {can && (
              <div className="flex items-center gap-1">
                <button className="icon-btn h-8 w-8 font-mono text-sm" aria-label="Bajar semitono" onClick={() => save(setlist.map((x, j) => (j === i ? { ...x, transpose: x.transpose - 1 } : x)))}>
                  −
                </button>
                <button className="icon-btn h-8 w-8 font-mono text-sm" aria-label="Subir semitono" onClick={() => save(setlist.map((x, j) => (j === i ? { ...x, transpose: x.transpose + 1 } : x)))}>
                  +
                </button>
                <button className="icon-btn hidden h-8 w-8 sm:inline-flex" disabled={i === 0} aria-label="Subir" onClick={() => move(i, -1)}>
                  <ArrowUp size={14} />
                </button>
                <button className="icon-btn hidden h-8 w-8 sm:inline-flex" disabled={i === setlist.length - 1} aria-label="Bajar" onClick={() => move(i, 1)}>
                  <ArrowDown size={14} />
                </button>
                <button className="icon-btn h-8 w-8 text-bateria" aria-label="Quitar" onClick={() => save(setlist.filter((_, j) => j !== i))}>
                  <X size={14} />
                </button>
              </div>
            )}
          </Card>
        );
      })}
      <div className="flex flex-wrap gap-2">
        {can && (
          <button className="btn-ghost" onClick={() => setAdding(true)}>
            <Plus size={16} /> Agregar canción
          </button>
        )}
        {setlist.length > 0 && (
          <a className="btn-primary" href={href('presentar', occ.key)}>
            <MonitorPlay size={16} /> Abrir Modo Presentación
          </a>
        )}
      </div>

      <Modal open={adding} onClose={() => setAdding(false)} title="Agregar del repertorio">
        <input className="input mb-3" placeholder="Buscar canción…" value={q} onChange={(e) => setQ(e.target.value)} autoFocus />
        <div className="space-y-2">
          {available.map((s) => (
            <button
              key={s.id}
              className="flex w-full items-center justify-between rounded-xl border border-white/10 px-3 py-2.5 text-left hover:bg-white/5"
              onClick={() => save([...setlist, { songId: s.id, transpose: 0 }])}
            >
              <span>
                <span className="block text-sm font-semibold">{s.title}</span>
                <span className="text-xs text-slate-400">
                  {displayKey(s.key, n)} · {s.bpm} BPM · {s.tags.join(', ')}
                </span>
              </span>
              <Plus size={16} className="text-voz" />
            </button>
          ))}
          {available.length === 0 && <p className="text-center text-sm text-slate-500">No hay más canciones para agregar.</p>}
        </div>
      </Modal>
    </div>
  );
}

// ---------------- Disponibilidad ----------------
function Availability({ occ }: { occ: Occurrence }) {
  const { data, me, roles, actions } = useApp();
  const admin = canSchedule(roles);
  const list = data.unavailabilities.filter((u) => u.occurrenceKey === occ.key);
  const mine = me ? list.find((u) => u.memberId === me.id) : undefined;
  const [who, setWho] = useState('');
  const [scope, setScope] = useState<UnavailabilityScope>('ensayo');
  const [note, setNote] = useState('');
  const scopes: UnavailabilityScope[] = ['ensayo', 'servicio', 'ambos'];

  return (
    <div className="space-y-4">
      {me && (
        <Card glow={mine ? '#FF3B5C' : undefined}>
          <p className="mb-1 font-semibold">¿Podés estar?</p>
          <p className="mb-3 text-sm text-slate-400">
            Ensayo {occ.rehearsalDate ? formatDateLong(occ.rehearsalDate) : '—'} {occ.rehearsalTime} · Servicio {formatDateLong(occ.date)} {occ.time}
          </p>
          <div className="flex flex-wrap gap-2">
            <button className={`chip ${!mine ? 'border-guitarra/60 bg-guitarra/15 text-guitarra' : 'border-white/10 text-slate-400'}`} onClick={() => mine && actions.removeUnavailability(mine.id)}>
              <Check size={12} /> Puedo a todo
            </button>
            {scopes.map((s) => (
              <button
                key={s}
                className={`chip ${mine?.scope === s ? 'border-bateria/60 bg-bateria/15 text-bateria' : 'border-white/10 text-slate-400 hover:bg-white/5'}`}
                onClick={() => actions.setUnavailability({ memberId: me.id, occurrenceKey: occ.key, scope: s })}
              >
                {scopeLabel[s]}
              </button>
            ))}
          </div>
        </Card>
      )}

      <Card>
        <p className="mb-3 font-semibold">Indisponibilidades cargadas ({list.length})</p>
        {list.length === 0 && <p className="text-sm text-slate-500">Todos disponibles por ahora.</p>}
        <div className="space-y-2">
          {list.map((u) => {
            const mem = data.members.find((m) => m.id === u.memberId);
            return (
              <div key={u.id} className="flex items-center gap-3 rounded-xl bg-white/[0.03] p-2.5">
                <Avatar member={mem} size={32} ring="#FF3B5C" />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{mem?.name}</p>
                  <p className="text-xs text-bateria">
                    {scopeLabel[u.scope]}
                    {u.note ? ` · ${u.note}` : ''}
                  </p>
                </div>
                {(admin || u.memberId === me?.id) && (
                  <button className="icon-btn h-8 w-8" aria-label="Quitar" onClick={() => actions.removeUnavailability(u.id)}>
                    <X size={14} />
                  </button>
                )}
              </div>
            );
          })}
        </div>

        {admin && (
          <div className="mt-4 grid gap-2 border-t border-white/5 pt-4 sm:grid-cols-[1fr_auto_1fr_auto]">
            <select className="input" value={who} onChange={(e) => setWho(e.target.value)} aria-label="Integrante">
              <option value="">Integrante…</option>
              {data.members.map((m) => (
                <option key={m.id} value={m.id}>
                  {m.name}
                </option>
              ))}
            </select>
            <select className="input" value={scope} onChange={(e) => setScope(e.target.value as UnavailabilityScope)} aria-label="Alcance">
              <option value="ensayo">Ensayo</option>
              <option value="servicio">Servicio</option>
              <option value="ambos">Ambos</option>
            </select>
            <input className="input" placeholder="Motivo (opcional)" value={note} onChange={(e) => setNote(e.target.value)} />
            <button
              className="btn-ghost"
              disabled={!who}
              onClick={async () => {
                await actions.setUnavailability({ memberId: who, occurrenceKey: occ.key, scope, note: note || undefined });
                setWho('');
                setNote('');
              }}
            >
              <Plus size={16} /> Cargar
            </button>
          </div>
        )}
      </Card>
    </div>
  );
}
