// Modelos de dominio de Afinados (Bloque 1).
// Cada interfaz se corresponde 1:1 con una tabla futura de Supabase (ver CLAUDE.md).

export type RoleId =
  | 'admin'
  | 'moderador'
  | 'director'
  | 'coro'
  | 'piano'
  | 'guitarra'
  | 'bajo'
  | 'bateria'
  | 'sonido_titular'
  | 'sonido_auxiliar'
  | 'proyeccion';

export type Avatar =
  | { kind: 'emoji'; value: string; bg: string }
  | { kind: 'photo'; value: string };

export type MusicContext = 'iglesia' | 'general' | 'ambos';

export interface Member {
  id: string;
  name: string;
  avatar: Avatar;
  roles: RoleId[];
  styles: string[];
  context: MusicContext;
  createdAt: string;
}

/** Capa 1: servicio fijo semanal. */
export interface FixedService {
  id: string;
  name: string;
  /** 0 = domingo … 6 = sábado */
  weekday: number;
  time: string; // HH:mm
  rehearsalDaysBefore: number; // 0 = mismo día
  rehearsalTime: string; // HH:mm
  active: boolean;
  color: string;
}

/** Capa 2: excepción de un solo día sobre un servicio fijo. */
export interface ServiceException {
  id: string;
  fixedServiceId: string;
  date: string; // YYYY-MM-DD
  name?: string;
  time?: string;
  rehearsalTime?: string;
  cancelled?: boolean;
  note?: string;
}

/** Capa 3: evento especial independiente. */
export interface SpecialEvent {
  id: string;
  name: string;
  date: string;
  time: string;
  rehearsalDate?: string;
  rehearsalTime?: string;
  note?: string;
  color: string;
}

/** Ocurrencia concreta (calculada, no se guarda). */
export interface Occurrence {
  key: string;
  source: 'fijo' | 'evento';
  refId: string;
  name: string;
  baseName?: string;
  date: string;
  time: string;
  rehearsalDate?: string;
  rehearsalTime?: string;
  isException: boolean;
  cancelled: boolean;
  note?: string;
  color: string;
}

export interface Lineup {
  director: string | null;
  coro: string[];
  piano: string | null;
  guitarra: string | null;
  bajo: string | null;
  bateria: string | null;
  sonidoTitular: string | null;
  sonidoAuxiliar: string | null;
  proyeccion: string | null;
}

export type SingleSlot = Exclude<keyof Lineup, 'coro'>;

export interface SetlistItem {
  songId: string;
  transpose: number;
  note?: string;
}

/** Asignación de equipo + lista para una ocurrencia. `id` = clave de ocurrencia. */
export interface Assignment {
  id: string;
  lineup: Lineup;
  setlist: SetlistItem[];
  updatedAt: string;
}

export type UnavailabilityScope = 'servicio' | 'ensayo' | 'ambos';

export interface Unavailability {
  id: string;
  memberId: string;
  occurrenceKey: string;
  scope: UnavailabilityScope;
  note?: string;
}

/** Bloque de Sonido: Titular + Auxiliar rotan juntos. */
export interface SoundTeam {
  id: string;
  name: string;
  titularId: string;
  auxiliarId: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  key: string;
  bpm: number;
  timeSignature: string;
  tags: string[];
  /** Formato: líneas con [Acorde]texto y secciones {Nombre}. */
  content: string;
  createdAt: string;
}

export type Notation = 'americana' | 'latina';

export interface Settings {
  currentUserId: string | null;
  testRole: RoleId | null;
  notation: Notation;
  coroSize: number;
}
