import type { FixedService, ServiceException, SpecialEvent } from '../types';
import { uid } from '../lib/image';
import { exceptionsRepo, eventsRepo, fixedRepo, assignmentsRepo, unavailRepo } from './repos';

export const fixedService = {
  list: () => fixedRepo.list(),
  save: (f: Omit<FixedService, 'id'> & { id?: string }) => fixedRepo.upsert({ ...f, id: f.id ?? uid() }),
  async remove(id: string) {
    await fixedRepo.remove(id);
    for (const e of await exceptionsRepo.list()) if (e.fixedServiceId === id) await exceptionsRepo.remove(e.id);
  },
};

export const exceptionService = {
  list: () => exceptionsRepo.list(),
  /** Crea o actualiza la excepción para (servicio fijo, fecha). Solo afecta esa fecha. */
  async save(e: Omit<ServiceException, 'id'>) {
    const existing = (await exceptionsRepo.list()).find((x) => x.fixedServiceId === e.fixedServiceId && x.date === e.date);
    return exceptionsRepo.upsert({ ...e, id: existing?.id ?? uid() });
  },
  async clear(fixedServiceId: string, date: string) {
    const existing = (await exceptionsRepo.list()).find((x) => x.fixedServiceId === fixedServiceId && x.date === date);
    if (existing) await exceptionsRepo.remove(existing.id);
  },
};

export const eventService = {
  list: () => eventsRepo.list(),
  save: (e: Omit<SpecialEvent, 'id'> & { id?: string }) => eventsRepo.upsert({ ...e, id: e.id ?? uid() }),
  async remove(id: string) {
    await eventsRepo.remove(id);
    const key = `e:${id}`;
    await assignmentsRepo.remove(key);
    for (const u of await unavailRepo.list()) if (u.occurrenceKey === key) await unavailRepo.remove(u.id);
  },
};
