import type { Member, SoundTeam } from '../types';
import { uid } from '../lib/image';
import { membersRepo, soundTeamsRepo, assignmentsRepo, unavailRepo } from './repos';

export const membersService = {
  list: () => membersRepo.list(),
  async save(m: Omit<Member, 'id' | 'createdAt'> & Partial<Pick<Member, 'id' | 'createdAt'>>) {
    const member: Member = { ...m, id: m.id ?? uid(), createdAt: m.createdAt ?? new Date().toISOString() };
    return membersRepo.upsert(member);
  },
  async remove(id: string) {
    await membersRepo.remove(id);
    // Limpieza de referencias (en Supabase: ON DELETE SET NULL / CASCADE).
    for (const u of await unavailRepo.list()) if (u.memberId === id) await unavailRepo.remove(u.id);
    for (const t of await soundTeamsRepo.list()) if (t.titularId === id || t.auxiliarId === id) await soundTeamsRepo.remove(t.id);
    for (const a of await assignmentsRepo.list()) {
      const l = { ...a.lineup, coro: a.lineup.coro.filter((x) => x !== id) };
      (Object.keys(l) as (keyof typeof l)[]).forEach((k) => {
        if (k !== 'coro' && l[k] === id) (l as Record<string, unknown>)[k] = null;
      });
      await assignmentsRepo.upsert({ ...a, lineup: l });
    }
  },
};

export const soundTeamsService = {
  list: () => soundTeamsRepo.list(),
  save: (t: Omit<SoundTeam, 'id'> & { id?: string }) => soundTeamsRepo.upsert({ ...t, id: t.id ?? uid() }),
  remove: (id: string) => soundTeamsRepo.remove(id),
};
