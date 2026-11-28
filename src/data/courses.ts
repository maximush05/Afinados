// Contenido estático del Curso Base (vista previa). En Bloque 2 migra a services/courses.ts + Supabase.

export interface CoursePreview {
  id: string;
  instrument: string;
  emoji: string;
  color: string;
  tagline: string;
  modules: string[];
  lessons: number;
  studio: string;
}

export const COURSES: CoursePreview[] = [
  {
    id: 'piano', instrument: 'Piano', emoji: '🎹', color: '#FACC15', tagline: 'Acordes, inversiones y colchones para adoración',
    modules: ['Postura y digitación', 'Tríadas mayores y menores', 'Inversiones y voice leading', 'Ritmos de mano izquierda', 'Pads y atmósferas'],
    lessons: 24, studio: 'Practicá con el stem de piano silenciado y la banda sonando.',
  },
  {
    id: 'guitarra', instrument: 'Guitarra', emoji: '🎸', color: '#10B981', tagline: 'Rasguidos, cejillas y arpegios',
    modules: ['Acordes abiertos', 'Rasguidos en 4/4 y 6/8', 'Cejilla y capo', 'Arpegios para baladas', 'Guitarra eléctrica: ambientes'],
    lessons: 22, studio: 'Loop de secciones para practicar cambios de acorde a tempo.',
  },
  {
    id: 'bajo', instrument: 'Bajo', emoji: '🎸', color: '#A855F7', tagline: 'Groove, raíz y quinta, y conexión con la batería',
    modules: ['Raíz y quinta', 'Lectura de cifrado', 'Bajo con bombo', 'Notas de paso', 'Dinámica en el coro'],
    lessons: 18, studio: 'Escuchá solo batería + bajo guía al 50 %.',
  },
  {
    id: 'bateria', instrument: 'Batería', emoji: '🥁', color: '#FF3B5C', tagline: 'Pulso firme, dinámica y transiciones',
    modules: ['Groove básico', 'Click y metrónomo', 'Fills de transición', 'Dinámica: de verso a coro', 'Toque con escobillas'],
    lessons: 20, studio: 'Visualizador de pulso a 60 FPS sobre el stem de batería.',
  },
  {
    id: 'voz', instrument: 'Voz', emoji: '🎤', color: '#00F0FF', tagline: 'Respiración, afinación y armonías de coro',
    modules: ['Respiración diafragmática', 'Afinación y oído', 'Armonías a dos y tres voces', 'Dirigir la congregación', 'Cuidado de la voz'],
    lessons: 21, studio: 'Separá tu voz de armonía y cantala sobre la pista.',
  },
];
