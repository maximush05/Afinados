import type { Assignment, Lineup, Member, Occurrence, RoleId, SingleSlot, SoundTeam, Unavailability, UnavailabilityScope } from '../types';
import { emptyLineup } from './roles';

/**
 * Algoritmo "Sugerir equipo equitativo".
 * - Por puesto, elige entre quienes tienen el rol y están disponibles a quien MENOS veces cubrió ese puesto.
 * - Desempate: quien hace más tiempo que no sirve en ese puesto; luego hash estable (variedad sin azar).
 * - Sonido rota como BLOQUE (SoundTeam). Proyección rota aparte.
 * - Nadie ocupa dos puestos de banda en la misma ocurrencia.
 */

export type Category = 'director' | 'coro' | 'piano' | 'guitarra' | 'bajo' | 'bateria' | 'sonidoTitular' | 'sonidoAuxiliar' | 'proyeccion';

interface Stat {
  count: number;
  last: string; // YYYY-MM-DD o ''
}

export type Stats = Map<string, Stat>; // clave `${categoria}|${memberId|teamId}`

const statKey = (cat: string, id: string) => `${cat}|${id}`;

export function buildStats(
  assignments: Assignment[],
  dateOf: (key: string) => string | undefined,
  excludeKey?: string,
  soundTeams: SoundTeam[] = [],
): Stats {
  const stats: Stats = new Map();
  const bump = (cat: string, id: string | null, date: string) => {
    if (!id) return;
    const k = statKey(cat, id);
    const s = stats.get(k) ?? { count: 0, last: '' };
    s.count++;
    if (date > s.last) s.last = date;
    stats.set(k, s);
  };
  for (const a of assignments) {
    if (a.id === excludeKey) continue;
    const date = dateOf(a.id);
    if (!date) continue;
    const l = a.lineup;
    (['director', 'piano', 'guitarra', 'bajo', 'bateria', 'sonidoTitular', 'sonidoAuxiliar', 'proyeccion'] as const).forEach((c) =>
      bump(c, l[c], date),
    );
    l.coro.forEach((id) => bump('coro', id, date));
    const team = soundTeams.find((t) => t.titularId === l.sonidoTitular && t.auxiliarId === l.sonidoAuxiliar);
    if (team) bump('sonidoBloque', team.id, date);
  }
  return stats;
}

export const getStat = (stats: Stats, cat: string, id: string): Stat => stats.get(statKey(cat, id)) ?? { count: 0, last: '' };

export function unavailabilityFor(
  memberId: string,
  occKey: string,
  unav: Unavailability[],
): UnavailabilityScope | null {
  const u = unav.find((x) => x.memberId === memberId && x.occurrenceKey === occKey);
  return u ? u.scope : null;
}

export const scopeLabel: Record<UnavailabilityScope, string> = {
  servicio: 'No puede ir al servicio',
  ensayo: 'No puede ir al ensayo',
  ambos: 'No puede ir al ensayo ni al servicio',
};

const hash = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
};

function rank(ids: string[], cat: string, stats: Stats, seed: string) {
  return [...ids].sort((a, b) => {
    const sa = getStat(stats, cat, a);
    const sb = getStat(stats, cat, b);
    if (sa.count !== sb.count) return sa.count - sb.count;
    if (sa.last !== sb.last) return sa.last.localeCompare(sb.last);
    return hash(seed + a) - hash(seed + b);
  });
}

export interface SuggestInput {
  occurrence: Occurrence;
  members: Member[];
  assignments: Assignment[];
  unavailabilities: Unavailability[];
  soundTeams: SoundTeam[];
  dateOf: (key: string) => string | undefined;
  coroSize: number;
}

export function suggestLineup(input: SuggestInput): Lineup {
  const { occurrence, members, assignments, unavailabilities, soundTeams, dateOf, coroSize } = input;
  const stats = buildStats(assignments, dateOf, occurrence.key, soundTeams);
  const available = (id: string) => !unavailabilityFor(id, occurrence.key, unavailabilities);
  const withRole = (r: RoleId) => members.filter((m) => m.roles.includes(r) && available(m.id)).map((m) => m.id);
  const used = new Set<string>();
  const lineup = emptyLineup();

  const pick = (cat: SingleSlot, role: RoleId) => {
    const candidates = rank(withRole(role).filter((id) => !used.has(id)), cat, stats, occurrence.key);
    const chosen = candidates[0] ?? null;
    if (chosen) used.add(chosen);
    lineup[cat] = chosen;
  };

  // Banda: director primero, luego instrumentos (los más escasos primero).
  pick('director', 'director');
  (['bateria', 'bajo', 'piano', 'guitarra'] as const).forEach((c) => pick(c, c));

  const coro = rank(withRole('coro').filter((id) => !used.has(id)), 'coro', stats, occurrence.key).slice(0, coroSize);
  coro.forEach((id) => used.add(id));
  lineup.coro = coro;

  // Sonido como bloque.
  const teams = soundTeams.filter((t) => available(t.titularId) && available(t.auxiliarId) && !used.has(t.titularId) && !used.has(t.auxiliarId));
  const teamRank = [...teams].sort((a, b) => {
    const sa = getStat(stats, 'sonidoBloque', a.id);
    const sb = getStat(stats, 'sonidoBloque', b.id);
    if (sa.count !== sb.count) return sa.count - sb.count;
    if (sa.last !== sb.last) return sa.last.localeCompare(sb.last);
    return hash(occurrence.key + a.id) - hash(occurrence.key + b.id);
  });
  if (teamRank[0]) {
    lineup.sonidoTitular = teamRank[0].titularId;
    lineup.sonidoAuxiliar = teamRank[0].auxiliarId;
    used.add(teamRank[0].titularId);
    used.add(teamRank[0].auxiliarId);
  } else {
    pick('sonidoTitular', 'sonido_titular');
    pick('sonidoAuxiliar', 'sonido_auxiliar');
  }

  // Proyección aparte.
  pick('proyeccion', 'proyeccion');
  return lineup;
}
