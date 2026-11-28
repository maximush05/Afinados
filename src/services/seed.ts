import type { Assignment, FixedService, Member, RoleId, ServiceException, Song, SoundTeam, SpecialEvent, Unavailability } from '../types';
import { addDays, todayISO, weekdayOf } from '../lib/dates';
import { buildOccurrences } from '../lib/occurrences';
import { suggestLineup } from '../lib/equity';
import { COLORS } from '../lib/roles';
import { kv } from './db';
import { assignmentsRepo, eventsRepo, exceptionsRepo, fixedRepo, membersRepo, songsRepo, soundTeamsRepo, unavailRepo } from './repos';

// Datos de ejemplo realistas. Todas las letras son ORIGINALES, escritas para la demo.

const EMOJIS: Record<string, string> = {
  director: '🎤', coro: '🎶', piano: '🎹', guitarra: '🎸', bajo: '🎸', bateria: '🥁',
  sonido_titular: '🎛️', sonido_auxiliar: '🎧', proyeccion: '📽️', admin: '⭐',
};

const m = (id: string, name: string, roles: RoleId[], styles: string[], color: string): Member => ({
  id,
  name,
  roles,
  styles,
  context: 'iglesia',
  avatar: { kind: 'emoji', value: EMOJIS[roles.find((r) => r !== 'admin' && r !== 'moderador') ?? 'admin'], bg: color },
  createdAt: '2026-01-10T12:00:00.000Z',
});

const MEMBERS: Member[] = [
  m('m-martin', 'Martín Gómez', ['admin', 'director'], ['Adoración', 'Pop'], COLORS.voz),
  m('m-lucia', 'Lucía Fernández', ['director', 'coro'], ['Adoración', 'Gospel'], COLORS.voz),
  m('m-ana', 'Ana Paz', ['moderador', 'coro'], ['Adoración', 'Folklore'], COLORS.voz),
  m('m-sofia', 'Sofía Ramírez', ['coro'], ['Gospel', 'Soul'], COLORS.voz),
  m('m-camila', 'Camila Torres', ['coro'], ['Pop', 'Adoración'], COLORS.voz),
  m('m-joaquin', 'Joaquín Pérez', ['coro', 'director'], ['Rock', 'Adoración'], COLORS.voz),
  m('m-tomas', 'Tomás Herrera', ['piano'], ['Jazz', 'Adoración'], COLORS.piano),
  m('m-valentina', 'Valentina Ruiz', ['piano', 'coro'], ['Clásica', 'Pop'], COLORS.piano),
  m('m-nicolas', 'Nicolás Álvarez', ['guitarra'], ['Rock', 'Indie'], COLORS.guitarra),
  m('m-agustin', 'Agustín Molina', ['guitarra', 'bajo'], ['Folklore', 'Pop'], COLORS.guitarra),
  m('m-federico', 'Federico Díaz', ['bajo'], ['Funk', 'Adoración'], COLORS.bajo),
  m('m-matias', 'Matías Romero', ['bateria'], ['Rock', 'Gospel'], COLORS.bateria),
  m('m-bruno', 'Bruno Castro', ['bateria'], ['Pop', 'Latino'], COLORS.bateria),
  m('m-leandro', 'Leandro Benítez', ['sonido_titular'], ['Rock'], COLORS.tech),
  m('m-ezequiel', 'Ezequiel Medina', ['sonido_titular', 'sonido_auxiliar'], ['Electrónica'], COLORS.tech),
  m('m-julieta', 'Julieta Acosta', ['sonido_auxiliar'], ['Pop'], COLORS.tech),
  m('m-rocio', 'Rocío Suárez', ['sonido_auxiliar'], ['Indie'], COLORS.tech),
  m('m-micaela', 'Micaela Rojas', ['proyeccion'], ['Adoración'], COLORS.tech),
  m('m-pablo', 'Pablo Giménez', ['proyeccion'], ['Pop'], COLORS.tech),
];

const SOUND_TEAMS: SoundTeam[] = [
  { id: 'st-1', name: 'Bloque A', titularId: 'm-leandro', auxiliarId: 'm-julieta' },
  { id: 'st-2', name: 'Bloque B', titularId: 'm-ezequiel', auxiliarId: 'm-rocio' },
];

const FIXED: FixedService[] = [
  { id: 'fs-viernes', name: 'Viernes — Remanentes', weekday: 5, time: '20:30', rehearsalDaysBefore: 1, rehearsalTime: '20:00', active: true, color: COLORS.bajo },
  { id: 'fs-sabado', name: 'Sábado — Reunión General', weekday: 6, time: '19:00', rehearsalDaysBefore: 0, rehearsalTime: '16:30', active: true, color: COLORS.voz },
];

export const SONGS: Song[] = [
  {
    id: 's-luz', title: 'Luz de la mañana', artist: 'Afinados (demo)', key: 'G', bpm: 72, timeSignature: '4/4', tags: ['Adoración', 'Lenta'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Intro}
[G] [D/F#] [Em] [C]

{Verso 1}
[G]Cuando el día [D/F#]todavía no empieza
[Em]ya tu voz me [C]llama por mi nombre
[G]Como el sol que [D/F#]rompe la tormenta
[Em]tu bondad me [C]alcanza una vez más

{Pre-coro}
[Am]Y no hay noche [C]que pueda apagar
[D]lo que encendiste en mí

{Coro}
[G]Luz de la mañana, [D]brilla en mi interior
[Em]Todo lo que tengo [C]te lo doy, Señor
[G]Fiel en cada paso, [D]firme en tu amor
[Em]Mi canción es tuya, [C]mi [D]co[G]razón

{Puente}
[Em]Ya amanece, [C]ya amanece
[G]tu verdad me [D]sostiene`,
  },
  {
    id: 's-rios', title: 'Ríos de gracia', artist: 'Afinados (demo)', key: 'D', bpm: 128, timeSignature: '4/4', tags: ['Celebración', 'Rápida'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Intro}
[D] [A] [Bm] [G]

{Verso 1}
[D]Hay un río que [A]baja del monte
[Bm]trae alegría, [G]limpia el corazón
[D]Donde llega todo [A]vuelve a la vida
[Bm]donde corre se [G]escucha una canción

{Coro}
[D]Ríos de gracia, [A]ríos de paz
[Bm]Corren por las calles [G]de esta ciudad
[D]Salten, canten, [A]vengan a ver
[Bm]Lo que Dios ha [G]hecho otra [A]vez

{Verso 2}
[D]Las montañas [A]aplauden contigo
[Bm]las ciudades [G]vuelven a cantar
[D]Lo que estaba [A]seco florece
[Bm]y el desierto [G]se convierte en mar`,
  },
  {
    id: 's-aqui', title: 'Aquí estoy', artist: 'Afinados (demo)', key: 'E', bpm: 68, timeSignature: '4/4', tags: ['Adoración', 'Lenta'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Verso 1}
[E]Con las manos [B/D#]vacías vengo
[C#m]sin nada que [A]ofrecer
[E]Solo traigo lo que [B/D#]tengo
[C#m]mi vida, mi [A]fe

{Coro}
[E]Aquí estoy, [B]aquí estoy
[C#m]Hacé de mí lo que [A]quieras vos
[E]Aquí estoy, [B]rendido estoy
[C#m]Tuyo es mi [A]tiempo, [B]tuya mi [E]voz

{Puente}
[A]Más de vos, [B]menos de mí
[C#m]Más de vos, [B]menos de mí`,
  },
  {
    id: 's-fuego', title: 'Fuego en el altar', artist: 'Afinados (demo)', key: 'Am', bpm: 110, timeSignature: '4/4', tags: ['Intensa', 'Media'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Intro}
[Am] [F] [C] [G]

{Verso 1}
[Am]Que no se apague el [F]fuego en el altar
[C]que no se enfríe lo que [G]vos encendiste
[Am]Que cada ofrenda [F]vuelva a brillar
[C]como la primera [G]vez que creíste

{Coro}
[F]Arde, [G]arde
[Am]Fuego santo en mi [C]interior
[F]Arde, [G]arde
[Am]Que se note [G]tu [F]amor`,
  },
  {
    id: 's-camino', title: 'Camino contigo', artist: 'Afinados (demo)', key: 'C', bpm: 92, timeSignature: '6/8', tags: ['Folklore', 'Media'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Verso 1}
[C]Por la quebrada [G/B]larga voy
[Am]con la guitarra y el [F]corazón
[C]Y en cada piedra [G/B]del sendero
[Am]encuentro huellas [F]de tu [G]amor

{Coro}
[F]Camino contigo, [G]no tengo temor
[Em]Tu mano me guía [Am]bajo el sol
[F]Camino contigo, [G]cerro y canción
[F]Sos mi [G]norte, mi [C]Dios`,
  },
  {
    id: 's-gloria', title: 'Gloria sin final', artist: 'Afinados (demo)', key: 'Bb', bpm: 76, timeSignature: '4/4', tags: ['Adoración', 'Cierre'],
    createdAt: '2026-01-10T12:00:00.000Z',
    content: `{Verso 1}
[Bb]Todo el cielo [F/A]canta
[Gm]toda la tierra [Eb]responde
[Bb]No hay otro nombre [F/A]tan alto
[Gm]no hay otro [Eb]trono

{Coro}
[Bb]Gloria, gloria, [F]gloria sin final
[Gm]Santo, santo, [Eb]santo es el que está
[Bb]Digno, digno, [F]digno de alabar
[Eb]Por siempre y [F]siempre [Bb]amén`,
  },
];

/** Carga los datos de ejemplo. Genera historial pasado con el algoritmo equitativo para que los conteos sean realistas. */
export async function seedDemo() {
  const today = todayISO();
  await membersRepo.replaceAll(MEMBERS);
  await soundTeamsRepo.replaceAll(SOUND_TEAMS);
  await fixedRepo.replaceAll(FIXED);
  await songsRepo.replaceAll(SONGS);

  // Excepción: el segundo viernes próximo pasa a "Reunión de Mujeres".
  let fri = today;
  while (weekdayOf(fri) !== 5) fri = addDays(fri, 1);
  const exFri = addDays(fri, 7);
  const exceptions: ServiceException[] = [
    { id: 'ex-mujeres', fixedServiceId: 'fs-viernes', date: exFri, name: 'Reunión de Mujeres', time: '20:00', note: 'Excepción de un solo día. Las semanas siguientes vuelven a ser Remanentes.' },
  ];
  await exceptionsRepo.replaceAll(exceptions);

  const year = Number(today.slice(0, 4));
  const xmas = today <= `${year}-12-24` ? `${year}-12-24` : `${year + 1}-12-24`;
  const events: SpecialEvent[] = [
    { id: 'ev-navidad', name: 'Noche de Navidad', date: xmas, time: '21:00', rehearsalDate: addDays(xmas, -2), rehearsalTime: '19:30', note: 'Servicio especial con coro ampliado.', color: COLORS.piano },
  ];
  await eventsRepo.replaceAll(events);

  // Historial: 5 semanas atrás + 2 semanas adelante.
  const occs = buildOccurrences(FIXED, exceptions, events, addDays(today, -35), addDays(today, 14), { includeCancelled: false });
  const dateOf = (k: string) => occs.find((o) => o.key === k)?.date;
  const unav: Unavailability[] = [];
  const upcoming = occs.filter((o) => o.date >= today);
  if (upcoming[0]) {
    unav.push({ id: 'u-1', memberId: 'm-matias', occurrenceKey: upcoming[0].key, scope: 'ensayo', note: 'Trabaja hasta tarde' });
    unav.push({ id: 'u-2', memberId: 'm-sofia', occurrenceKey: upcoming[0].key, scope: 'ambos', note: 'Viaje familiar' });
  }
  if (upcoming[1]) unav.push({ id: 'u-3', memberId: 'm-leandro', occurrenceKey: upcoming[1].key, scope: 'servicio' });
  await unavailRepo.replaceAll(unav);

  const assignments: Assignment[] = [];
  const setlists = [
    ['s-rios', 's-luz', 's-aqui'],
    ['s-fuego', 's-camino', 's-gloria'],
    ['s-rios', 's-aqui', 's-gloria'],
  ];
  occs
    .filter((o) => o.date < addDays(today, 8))
    .forEach((o, i) => {
      const lineup = suggestLineup({ occurrence: o, members: MEMBERS, assignments, unavailabilities: unav, soundTeams: SOUND_TEAMS, dateOf, coroSize: 2 });
      assignments.push({
        id: o.key,
        lineup,
        setlist: setlists[i % setlists.length].map((songId) => ({ songId, transpose: 0 })),
        updatedAt: new Date().toISOString(),
      });
    });
  await assignmentsRepo.replaceAll(assignments);
  await kv.set('seeded', true);
}

export async function ensureSeed() {
  if (!(await kv.get('seeded', false))) await seedDemo();
}

