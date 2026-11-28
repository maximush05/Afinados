import type { Lineup, RoleId, SingleSlot } from '../types';

export const COLORS = {
  voz: '#00F0FF',
  bateria: '#FF3B5C',
  bajo: '#A855F7',
  piano: '#FACC15',
  guitarra: '#10B981',
  tech: '#3B82F6',
  neutro: '#E2E8F0',
} as const;

export interface RoleInfo {
  id: RoleId;
  label: string;
  short: string;
  color: string;
  group: 'Gestión' | 'Voces' | 'Músico' | 'Sonido' | 'Proyección';
}

export const ROLES: Record<RoleId, RoleInfo> = {
  admin: { id: 'admin', label: 'Admin', short: 'Admin', color: COLORS.neutro, group: 'Gestión' },
  moderador: { id: 'moderador', label: 'Moderador', short: 'Mod', color: COLORS.neutro, group: 'Gestión' },
  director: { id: 'director', label: 'Director/Vocalista', short: 'Director', color: COLORS.voz, group: 'Voces' },
  coro: { id: 'coro', label: 'Coro', short: 'Coro', color: COLORS.voz, group: 'Voces' },
  piano: { id: 'piano', label: 'Piano', short: 'Piano', color: COLORS.piano, group: 'Músico' },
  guitarra: { id: 'guitarra', label: 'Guitarra', short: 'Guitarra', color: COLORS.guitarra, group: 'Músico' },
  bajo: { id: 'bajo', label: 'Bajo', short: 'Bajo', color: COLORS.bajo, group: 'Músico' },
  bateria: { id: 'bateria', label: 'Batería', short: 'Batería', color: COLORS.bateria, group: 'Músico' },
  sonido_titular: { id: 'sonido_titular', label: 'Sonido Titular', short: 'Sonido T.', color: COLORS.tech, group: 'Sonido' },
  sonido_auxiliar: { id: 'sonido_auxiliar', label: 'Sonido Auxiliar', short: 'Sonido A.', color: COLORS.tech, group: 'Sonido' },
  proyeccion: { id: 'proyeccion', label: 'Proyección', short: 'Proyección', color: COLORS.tech, group: 'Proyección' },
};

export const ROLE_GROUPS: { group: RoleInfo['group']; roles: RoleId[] }[] = [
  { group: 'Gestión', roles: ['admin', 'moderador'] },
  { group: 'Voces', roles: ['director', 'coro'] },
  { group: 'Músico', roles: ['piano', 'guitarra', 'bajo', 'bateria'] },
  { group: 'Sonido', roles: ['sonido_titular', 'sonido_auxiliar'] },
  { group: 'Proyección', roles: ['proyeccion'] },
];

/** Roles que se ofrecen en el selector rápido de prueba. */
export const TEST_ROLES: RoleId[] = ['admin', 'moderador', 'director', 'coro', 'guitarra', 'sonido_titular', 'proyeccion'];

export interface SlotInfo {
  slot: SingleSlot | 'coro';
  label: string;
  role: RoleId;
  color: string;
}

export const SLOTS: SlotInfo[] = [
  { slot: 'director', label: 'Director/Vocalista', role: 'director', color: COLORS.voz },
  { slot: 'coro', label: 'Coro', role: 'coro', color: COLORS.voz },
  { slot: 'piano', label: 'Piano', role: 'piano', color: COLORS.piano },
  { slot: 'guitarra', label: 'Guitarra', role: 'guitarra', color: COLORS.guitarra },
  { slot: 'bajo', label: 'Bajo', role: 'bajo', color: COLORS.bajo },
  { slot: 'bateria', label: 'Batería', role: 'bateria', color: COLORS.bateria },
  { slot: 'sonidoTitular', label: 'Sonido Titular', role: 'sonido_titular', color: COLORS.tech },
  { slot: 'sonidoAuxiliar', label: 'Sonido Auxiliar', role: 'sonido_auxiliar', color: COLORS.tech },
  { slot: 'proyeccion', label: 'Proyección', role: 'proyeccion', color: COLORS.tech },
];

export const emptyLineup = (): Lineup => ({
  director: null,
  coro: [],
  piano: null,
  guitarra: null,
  bajo: null,
  bateria: null,
  sonidoTitular: null,
  sonidoAuxiliar: null,
  proyeccion: null,
});

export const lineupMembers = (l: Lineup): string[] =>
  [l.director, ...l.coro, l.piano, l.guitarra, l.bajo, l.bateria, l.sonidoTitular, l.sonidoAuxiliar, l.proyeccion].filter(
    (x): x is string => !!x,
  );

/** Puestos que ocupa un integrante dentro de un lineup. */
export const slotsOf = (l: Lineup, memberId: string): SlotInfo[] =>
  SLOTS.filter((s) => (s.slot === 'coro' ? l.coro.includes(memberId) : l[s.slot] === memberId));

export const primaryColor = (roles: RoleId[]): string => {
  const order: RoleId[] = ['director', 'coro', 'piano', 'guitarra', 'bajo', 'bateria', 'sonido_titular', 'sonido_auxiliar', 'proyeccion', 'admin', 'moderador'];
  const r = order.find((o) => roles.includes(o));
  return r ? ROLES[r].color : COLORS.neutro;
};

// ---- Permisos ----
export const canManage = (roles: RoleId[]) => roles.some((r) => r === 'admin' || r === 'moderador');
export const canSchedule = (roles: RoleId[]) => canManage(roles) || roles.includes('director');
export const canEditSongs = canSchedule;

export type PresentationView = 'musicos' | 'coro' | 'proyeccion';
export const defaultView = (roles: RoleId[]): PresentationView => {
  if (roles.includes('proyeccion')) return 'proyeccion';
  if (roles.includes('coro') && !roles.some((r) => ['piano', 'guitarra', 'bajo', 'bateria', 'director'].includes(r))) return 'coro';
  return 'musicos';
};
