import type { Assignment, Lineup, SetlistItem, Unavailability } from '../types';
import { emptyLineup } from '../lib/roles';
import { uid } from '../lib/image';
import { assignmentsRepo, unavailRepo } from './repos';

const now = () => new Date().toISOString();

async function getOrEmpty(key: string): Promise<Assignment> {
  return (await assignmentsRepo.get(key)) ?? { id: key, lineup: emptyLineup(), setlist: [], updatedAt: now() };
}

export const scheduleService = {
  listAssignments: () => assignmentsRepo.list(),
  async setLineup(key: string, lineup: Lineup) {
    const a = await getOrEmpty(key);
    return assignmentsRepo.upsert({ ...a, lineup, updatedAt: now() });
  },
  async setSetlist(key: string, setlist: SetlistItem[]) {
    const a = await getOrEmpty(key);
    return assignmentsRepo.upsert({ ...a, setlist, updatedAt: now() });
  },

  listUnavailabilities: () => unavailRepo.list(),
  async setUnavailability(u: Omit<Unavailability, 'id'>) {
    const existing = (await unavailRepo.list()).find((x) => x.memberId === u.memberId && x.occurrenceKey === u.occurrenceKey);
    return unavailRepo.upsert({ ...u, id: existing?.id ?? uid() });
  },
  removeUnavailability: (id: string) => unavailRepo.remove(id),
};
