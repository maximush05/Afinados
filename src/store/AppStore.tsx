import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import type {
  Assignment, FixedService, Lineup, Member, Occurrence, RoleId, ServiceException, SetlistItem, Settings, Song, SoundTeam, SpecialEvent, Unavailability,
} from '../types';
import {
  DEFAULT_SETTINGS, ensureSeed, eventService, exceptionService, fixedService, kv, membersService, scheduleService, seedDemo, settingsService, songsService, soundTeamsService,
} from '../services';
import { buildOccurrences, findOccurrence } from '../lib/occurrences';
import { suggestLineup } from '../lib/equity';
import { emptyLineup, lineupMembers } from '../lib/roles';
import { addDays, todayISO } from '../lib/dates';

export interface AppData {
  members: Member[];
  soundTeams: SoundTeam[];
  fixed: FixedService[];
  exceptions: ServiceException[];
  events: SpecialEvent[];
  assignments: Assignment[];
  unavailabilities: Unavailability[];
  songs: Song[];
  settings: Settings;
}

const EMPTY: AppData = {
  members: [], soundTeams: [], fixed: [], exceptions: [], events: [], assignments: [], unavailabilities: [], songs: [], settings: DEFAULT_SETTINGS,
};

async function loadAll(): Promise<AppData> {
  await ensureSeed();
  const [members, soundTeams, fixed, exceptions, events, assignments, unavailabilities, songs, settings] = await Promise.all([
    membersService.list(), soundTeamsService.list(), fixedService.list(), exceptionService.list(), eventService.list(),
    scheduleService.listAssignments(), scheduleService.listUnavailabilities(), songsService.list(), settingsService.get(),
  ]);
  return { members, soundTeams, fixed, exceptions, events, assignments, unavailabilities, songs, settings };
}

function useAppState() {
  const [data, setData] = useState<AppData>(EMPTY);
  const [ready, setReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const reload = useCallback(async () => setData(await loadAll()), []);
  useEffect(() => {
    reload().then(() => setReady(true));
  }, [reload]);

  const notify = useCallback((msg: string) => {
    setToast(msg);
    window.setTimeout(() => setToast((t) => (t === msg ? null : t)), 2600);
  }, []);

  /** Ejecuta una mutación del servicio y recarga el estado. */
  const run = useCallback(
    async (fn: () => Promise<unknown>, msg?: string) => {
      await fn();
      await reload();
      if (msg) notify(msg);
    },
    [reload, notify],
  );

  const me = data.members.find((m) => m.id === data.settings.currentUserId) ?? null;
  const roles: RoleId[] = data.settings.testRole ? [data.settings.testRole] : me?.roles ?? [];

  const occurrenceDate = useCallback(
    (key: string) => findOccurrence(key, data.fixed, data.exceptions, data.events)?.date,
    [data.fixed, data.exceptions, data.events],
  );

  const occurrencesBetween = useCallback(
    (from: string, to: string) => buildOccurrences(data.fixed, data.exceptions, data.events, from, to),
    [data.fixed, data.exceptions, data.events],
  );

  const getOccurrence = useCallback(
    (key: string) => findOccurrence(key, data.fixed, data.exceptions, data.events),
    [data.fixed, data.exceptions, data.events],
  );

  const getAssignment = useCallback((key: string) => data.assignments.find((a) => a.id === key), [data.assignments]);

  const upcoming = useMemo(
    () => buildOccurrences(data.fixed, data.exceptions, data.events, todayISO(), addDays(todayISO(), 60), { includeCancelled: false }),
    [data.fixed, data.exceptions, data.events],
  );

  const suggest = useCallback(
    (occ: Occurrence): Lineup =>
      suggestLineup({
        occurrence: occ,
        members: data.members,
        assignments: data.assignments,
        unavailabilities: data.unavailabilities,
        soundTeams: data.soundTeams,
        dateOf: occurrenceDate,
        coroSize: data.settings.coroSize,
      }),
    [data, occurrenceDate],
  );

  const actions = {
    saveSettings: (s: Partial<Settings>) => run(() => settingsService.save({ ...data.settings, ...s })),
    saveMember: (m: Parameters<typeof membersService.save>[0], msg = 'Integrante guardado') => run(() => membersService.save(m), msg),
    async completeOnboarding(m: Parameters<typeof membersService.save>[0]) {
      const saved = await membersService.save(m);
      await settingsService.save({ ...data.settings, currentUserId: saved.id });
      await reload();
      notify(`¡Bienvenido/a, ${saved.name.split(' ')[0]}!`);
    },
    removeMember: (id: string) => run(() => membersService.remove(id), 'Integrante eliminado'),
    saveSoundTeam: (t: Parameters<typeof soundTeamsService.save>[0]) => run(() => soundTeamsService.save(t), 'Bloque de sonido guardado'),
    removeSoundTeam: (id: string) => run(() => soundTeamsService.remove(id), 'Bloque eliminado'),

    saveFixed: (f: Parameters<typeof fixedService.save>[0]) => run(() => fixedService.save(f), 'Servicio fijo guardado'),
    removeFixed: (id: string) => run(() => fixedService.remove(id), 'Servicio fijo eliminado'),
    saveException: (e: Omit<ServiceException, 'id'>) => run(() => exceptionService.save(e), 'Excepción guardada solo para esa fecha'),
    clearException: (fid: string, date: string) => run(() => exceptionService.clear(fid, date), 'Se restauró el servicio fijo'),
    saveEvent: (e: Parameters<typeof eventService.save>[0]) => run(() => eventService.save(e), 'Evento guardado'),
    removeEvent: (id: string) => run(() => eventService.remove(id), 'Evento eliminado'),

    setLineup: (key: string, l: Lineup, msg?: string) => run(() => scheduleService.setLineup(key, l), msg),
    /** Sugiere equipos en secuencia: cada sugerencia tiene en cuenta las anteriores. */
    async fillLineups(occs: Occurrence[], onlyEmpty = true) {
      const acc = [...data.assignments];
      let n = 0;
      for (const o of occs) {
        const i = acc.findIndex((a) => a.id === o.key);
        if (onlyEmpty && i >= 0 && lineupMembers(acc[i].lineup).length) continue;
        const lineup = suggestLineup({
          occurrence: o, members: data.members, assignments: acc, unavailabilities: data.unavailabilities,
          soundTeams: data.soundTeams, dateOf: occurrenceDate, coroSize: data.settings.coroSize,
        });
        await scheduleService.setLineup(o.key, lineup);
        const next = { ...(i >= 0 ? acc[i] : { id: o.key, setlist: [], lineup: emptyLineup(), updatedAt: '' }), lineup };
        if (i >= 0) acc[i] = next;
        else acc.push(next);
        n++;
      }
      await reload();
      notify(n ? `Se sugirió equipo para ${n} fecha(s)` : 'Todas las fechas ya tienen equipo');
    },
    setSetlist: (key: string, s: SetlistItem[], msg?: string) => run(() => scheduleService.setSetlist(key, s), msg),
    setUnavailability: (u: Omit<Unavailability, 'id'>) => run(() => scheduleService.setUnavailability(u), 'Indisponibilidad registrada'),
    removeUnavailability: (id: string) => run(() => scheduleService.removeUnavailability(id), 'Indisponibilidad quitada'),

    saveSong: (s: Parameters<typeof songsService.save>[0]) => run(() => songsService.save(s), 'Canción guardada'),
    removeSong: (id: string) => run(() => songsService.remove(id), 'Canción eliminada'),

    async resetDemo() {
      const keepUser = me;
      await kv.clearAll();
      await seedDemo();
      if (keepUser) {
        await membersService.save(keepUser);
        await settingsService.save({ ...DEFAULT_SETTINGS, currentUserId: keepUser.id, notation: data.settings.notation });
      }
      await reload();
      notify('Datos de ejemplo restablecidos');
    },
    async logout() {
      await settingsService.save({ ...data.settings, currentUserId: null, testRole: null });
      await reload();
    },
  };

  return {
    data, ready, toast, notify, me, roles, actions,
    occurrencesBetween, getOccurrence, getAssignment, upcoming, suggest, occurrenceDate,
  };
}

export type AppStore = ReturnType<typeof useAppState>;
const Ctx = createContext<AppStore | null>(null);

export function AppProvider({ children }: { children: ReactNode }) {
  const store = useAppState();
  return <Ctx.Provider value={store}>{children}</Ctx.Provider>;
}

export function useApp() {
  const s = useContext(Ctx);
  if (!s) throw new Error('useApp fuera de AppProvider');
  return s;
}

export const useMember = (id: string | null | undefined) => {
  const { data } = useApp();
  return id ? data.members.find((m) => m.id === id) : undefined;
};
