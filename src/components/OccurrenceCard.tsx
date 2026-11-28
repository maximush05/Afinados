import { CalendarClock, Mic2, Sparkles, Ban } from 'lucide-react';
import type { Occurrence } from '../types';
import { formatDateShort, relativeDay } from '../lib/dates';
import { lineupMembers, slotsOf } from '../lib/roles';
import { href } from '../lib/router';
import { useApp } from '../store/AppStore';
import { Avatar } from './Avatar';

export function OccurrenceRow({ occ }: { occ: Occurrence }) {
  const { getAssignment, data, me } = useApp();
  const a = getAssignment(occ.key);
  const team = a ? lineupMembers(a.lineup) : [];
  const mySlots = a && me ? slotsOf(a.lineup, me.id) : [];
  const unav = data.unavailabilities.filter((u) => u.occurrenceKey === occ.key).length;

  return (
    <a
      href={href('servicio', occ.key)}
      className={`glass group flex items-center gap-3 p-3 transition hover:bg-white/[0.07] ${occ.cancelled ? 'opacity-50' : ''}`}
    >
      <div className="flex w-14 shrink-0 flex-col items-center rounded-xl border py-1.5" style={{ borderColor: occ.color + '55', background: occ.color + '12' }}>
        <span className="text-[10px] font-semibold uppercase" style={{ color: occ.color }}>
          {formatDateShort(occ.date).split(' ')[0]}
        </span>
        <span className="font-display text-xl font-bold leading-none">{occ.date.slice(8)}</span>
        <span className="text-[10px] text-slate-400">{occ.time}</span>
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-1.5">
          <p className={`truncate font-semibold ${occ.cancelled ? 'line-through' : ''}`}>{occ.name}</p>
          {occ.isException && !occ.cancelled && <Sparkles size={13} className="shrink-0 text-piano" aria-label="Excepción de un día" />}
          {occ.source === 'evento' && <span className="shrink-0 rounded-full bg-piano/15 px-1.5 py-0.5 text-[9px] font-bold uppercase text-piano">Evento</span>}
          {occ.cancelled && <Ban size={13} className="shrink-0 text-bateria" />}
        </div>
        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
          <CalendarClock size={12} />
          {formatDateShort(occ.date)} · {relativeDay(occ.date)}
          {occ.rehearsalDate && <span className="hidden sm:inline"> · Ensayo {formatDateShort(occ.rehearsalDate)} {occ.rehearsalTime}</span>}
        </p>
        <div className="mt-1.5 flex items-center gap-2">
          <div className="flex -space-x-2">
            {team.slice(0, 6).map((id) => {
              const mem = data.members.find((x) => x.id === id);
              return mem ? <Avatar key={id} member={mem} size={22} /> : null;
            })}
          </div>
          {team.length === 0 && <span className="text-xs text-slate-500">Sin equipo asignado</span>}
          {mySlots.length > 0 && (
            <span className="flex items-center gap-1 rounded-full px-2 py-0.5 text-[10px] font-semibold" style={{ color: mySlots[0].color, background: mySlots[0].color + '1a' }}>
              <Mic2 size={10} /> {mySlots.map((s) => s.label).join(', ')}
            </span>
          )}
          {unav > 0 && <span className="text-[10px] font-medium text-bateria">{unav} no disp.</span>}
        </div>
      </div>
    </a>
  );
}
