import type { Song } from '../types';
import { uid } from '../lib/image';
import { songsRepo, assignmentsRepo } from './repos';

export const songsService = {
  list: () => songsRepo.list(),
  save: (s: Omit<Song, 'id' | 'createdAt'> & Partial<Pick<Song, 'id' | 'createdAt'>>) =>
    songsRepo.upsert({ ...s, id: s.id ?? uid(), createdAt: s.createdAt ?? new Date().toISOString() }),
  async remove(id: string) {
    await songsRepo.remove(id);
    for (const a of await assignmentsRepo.list()) {
      if (a.setlist.some((i) => i.songId === id)) await assignmentsRepo.upsert({ ...a, setlist: a.setlist.filter((i) => i.songId !== id) });
    }
  },
};
