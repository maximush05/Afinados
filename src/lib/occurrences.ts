import type { FixedService, Occurrence, ServiceException, SpecialEvent } from '../types';
import { addDays, parseISO, toISO } from './dates';

export const fixedKey = (fixedId: string, date: string) => `f:${fixedId}:${date}`;
export const eventKey = (eventId: string) => `e:${eventId}`;

/**
 * Expande el calendario en 3 capas para el rango [from, to]:
 * 1) servicios fijos activos, 2) excepciones de un solo día, 3) eventos especiales.
 */
export function buildOccurrences(
  fixed: FixedService[],
  exceptions: ServiceException[],
  events: SpecialEvent[],
  from: string,
  to: string,
  { includeCancelled = true } = {},
): Occurrence[] {
  const out: Occurrence[] = [];
  const excMap = new Map(exceptions.map((e) => [`${e.fixedServiceId}:${e.date}`, e]));

  for (const fs of fixed) {
    if (!fs.active) continue;
    const start = parseISO(from);
    const delta = (fs.weekday - start.getDay() + 7) % 7;
    start.setDate(start.getDate() + delta);
    for (let d = toISO(start); d <= to; d = addDays(d, 7)) {
      const ex = excMap.get(`${fs.id}:${d}`);
      if (ex?.cancelled && !includeCancelled) continue;
      out.push({
        key: fixedKey(fs.id, d),
        source: 'fijo',
        refId: fs.id,
        name: ex?.name || fs.name,
        baseName: fs.name,
        date: d,
        time: ex?.time || fs.time,
        rehearsalDate: addDays(d, -fs.rehearsalDaysBefore),
        rehearsalTime: ex?.rehearsalTime || fs.rehearsalTime,
        isException: !!ex,
        cancelled: !!ex?.cancelled,
        note: ex?.note,
        color: fs.color,
      });
    }
  }

  for (const ev of events) {
    if (ev.date < from || ev.date > to) continue;
    out.push({
      key: eventKey(ev.id),
      source: 'evento',
      refId: ev.id,
      name: ev.name,
      date: ev.date,
      time: ev.time,
      rehearsalDate: ev.rehearsalDate,
      rehearsalTime: ev.rehearsalTime,
      isException: false,
      cancelled: false,
      note: ev.note,
      color: ev.color,
    });
  }

  return out.sort((a, b) => (a.date + a.time).localeCompare(b.date + b.time));
}

/** Busca una ocurrencia por clave (aunque esté fuera del rango visible). */
export function findOccurrence(
  key: string,
  fixed: FixedService[],
  exceptions: ServiceException[],
  events: SpecialEvent[],
): Occurrence | undefined {
  if (key.startsWith('e:')) {
    const ev = events.find((e) => e.id === key.slice(2));
    return ev ? buildOccurrences([], [], [ev], ev.date, ev.date)[0] : undefined;
  }
  const [, fid, date] = key.split(':');
  const fs = fixed.find((f) => f.id === fid);
  if (!fs || !date) return undefined;
  return buildOccurrences([{ ...fs, active: true }], exceptions, [], date, date)[0];
}
