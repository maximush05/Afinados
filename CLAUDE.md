# CLAUDE.md — Afinados

Guía de arquitectura y reglas del proyecto para cualquier sesión de desarrollo (humana o con Claude).

**Afinados** es una aplicación web Mobile-First y Desktop para músicos, bandas y equipos de adoración/cabina.
Estética de estudio moderno: *"ver el sonido"*.

---

## 0. Reglas generales (aplican a los dos bloques)

### Stack
- **Vite + React 18 + TypeScript (strict)**.
- **Tailwind CSS 3** para estilos. Nada de CSS-in-JS.
- **Framer Motion** solo vía `LazyMotion` + `domAnimation` y componentes `m.*` (nunca `motion.*`) para mantener el bundle liviano.
- **Lucide React** para íconos (importación por ícono, tree-shaking).
- Sin router externo: enrutador por hash propio en `src/lib/router.ts` (`#/ruta`). Funciona en Vercel sin configuración de servidor.
- Deploy: GitHub → Vercel (preset Vite, `npm run build`, salida `dist/`).

### Estética ("ver el sonido")
- Fondo base `#090A0F` (`bg-ink`). Superficies con glassmorphism **sutil**: `.glass` (blanco 4–6 %, `backdrop-blur` moderado, borde blanco 8 %).
- Código de color por rol/instrumento — **única fuente de verdad: `src/lib/roles.ts`**. Nunca hardcodear colores de rol en componentes.

  | Rol / instrumento | Color |
  |---|---|
  | Voz (Director/Vocalista, Coro) | `#00F0FF` |
  | Batería | `#FF3B5C` |
  | Bajo | `#A855F7` |
  | Piano | `#FACC15` |
  | Guitarra | `#10B981` |
  | Sonido / Proyección | `#3B82F6` |
  | Admin / Moderador | `#E2E8F0` (neutro) |

- Motion: transiciones de página cortas (≤ 250 ms), *stagger* en listas, drawer con *spring*. Respetar `prefers-reduced-motion` (`MotionConfig reducedMotion="user"`).
- Mobile-First: todo se diseña para 360 px de ancho y escala a escritorio (sidebar fija desde `lg`).

### Idioma y formato
- Toda la interfaz en **español rioplatense neutro** (vos/tuteo cálido: "¿cómo estás?").
- Fechas visibles en formato **DD-MM-AAAA** (`formatDate` en `src/lib/dates.ts`). Internamente se guardan como `YYYY-MM-DD` (ISO local, sin zona horaria).
- Notación de acordes configurable: americana (C D E) o latina (Do Re Mi).

### Capa de datos (regla de oro)
- **Los componentes nunca tocan `localStorage` directamente.** Todo pasa por `src/services/*`.
- Todas las funciones de servicio son **asíncronas** (`Promise`) aunque hoy lean `localStorage`, para que la migración a Supabase sea reemplazar la implementación sin tocar la UI.
- `src/services/db.ts` define el adaptador (`Table<T>`: `list / get / upsert / remove / replaceAll`). Para migrar: crear `supabaseDb.ts` con la misma interfaz y cambiar el export en `db.ts`.
- El estado global vive en `src/store/AppStore.tsx` (React Context): carga todo al iniciar y expone acciones que llaman a los servicios y refrescan el estado.
- Los datos de ejemplo están en `src/services/seed.ts` (realistas, en español, letras **originales** — nunca cargar letras con copyright).

### Calidad
- `npm run build` (incluye `tsc --noEmit`) debe compilar sin errores ni warnings de tipos antes de cada commit.
- Componentes chicos y legibles; lógica pura (acordes, fechas, equidad) en `src/lib/` sin dependencias de React para poder testearla.
- Accesibilidad: botones con `aria-label` cuando solo tienen ícono, foco visible, contraste AA en Modo Presentación.

---

## 1. BLOQUE 1 — MVP actual (construido)

### Estructura
```
src/
  main.tsx, App.tsx          → arranque, LazyMotion, enrutado
  types.ts                   → modelos de dominio
  lib/
    roles.ts                 → roles, colores, permisos
    dates.ts                 → fechas locales, formato DD-MM-AAAA
    occurrences.ts           → expansión del calendario en 3 capas
    equity.ts                → algoritmo "Sugerir equipo equitativo"
    chords.ts                → parser ChordPro simplificado + transposición
    router.ts                → enrutador por hash
    image.ts                 → redimensionado de fotos de perfil
  services/
    db.ts                    → adaptador de almacenamiento (localStorage hoy)
    seed.ts                  → datos de ejemplo
    members / services / schedule / songs / settings .ts
  store/AppStore.tsx         → contexto global + acciones
  components/                → Layout, Drawer, Avatar, RoleBadge, Modal, etc.
  pages/                     → Onboarding, Home, Services, ServiceDetail, Team,
                               Repertoire, SongView, SongEditor, Presentation,
                               Course, Profile
```

### Funcionalidades
1. **Bienvenida humana (Onboarding)** — "Hola, ¿cómo estás?", nombre, foto (subida y redimensionada a 256 px) o avatar emoji, roles (`Admin`, `Moderador`, `Director/Vocalista`, `Coro`, `Músico` → Piano/Guitarra/Bajo/Batería, `Sonido` → Titular/Auxiliar, `Proyección`), estilos musicales y contexto (iglesia/adoración, música general o ambos). Repetible desde Opciones.
2. **Menú hamburguesa** (drawer en mobile, sidebar en desktop): Inicio, Servicios, Repertorio, Equipo, Curso Base, Opciones.
3. **Inicio** — saludo personalizado según la hora, tarjeta destacada del próximo servicio asignado al usuario, accesos rápidos.
4. **Servicios — calendario en 3 capas** (`lib/occurrences.ts`):
   - *Capa 1: servicios fijos* (`FixedService`): día de semana, horario, ensayo asociado (`rehearsalDaysBefore` + hora), pausable. Precargados: **Viernes — Remanentes** y **Sábado — Reunión General**.
   - *Capa 2: excepciones de un solo día* (`ServiceException`, clave `fixedServiceId + fecha`): renombrar, cambiar horario o cancelar **solo esa fecha**.
   - *Capa 3: eventos especiales* (`SpecialEvent`): cualquier fecha/hora nueva.
   - Cada ocurrencia tiene clave estable: `f:<fixedId>:<YYYY-MM-DD>` o `e:<eventId>`. Asignaciones, listas e indisponibilidades se cuelgan de esa clave.
5. **Cronograma equitativo** (`lib/equity.ts`):
   - Indisponibilidades por integrante y ocurrencia, con alcance `servicio`, `ensayo` o `ambos`.
   - "Sugerir equipo equitativo": por cada puesto elige, entre quienes tienen el rol y están disponibles, a quien **menos veces cubrió** ese puesto (desempate: quien hace más tiempo que no sirve, luego hash estable).
   - **Sonido = un bloque** (`SoundTeam`: Titular + Auxiliar). Rota por bloque; si ningún bloque está completo, arma uno con los individuos disponibles.
   - **Proyección** rota aparte.
   - Una persona no se asigna a dos puestos de banda en la misma ocurrencia.
   - 100 % editable a mano; si se asigna a alguien no disponible se muestra alerta visual (borde rojo + ícono + motivo).
6. **Repertorio compartido** — canciones con letra y acordes (formato `[Acorde]texto`, secciones con `{Nombre}`), tonalidad, BPM, compás. Transposición en vivo `−` / `+` semitonos.
7. **Lista del servicio** — Director/Admin/Moderador arman la lista de cada ocurrencia (orden, transposición por canción).
8. **Modo Presentación** — pantalla negra de alto contraste, navegación canción a canción (botones, flechas del teclado, swipe). Vistas: **Músicos** (acordes grandes), **Coro** (solo letra limpia), **Proyección** (pantalla limpia, diapositiva por sección).
9. **Curso Base (vista previa)** — tarjetas por instrumento (Piano, Guitarra, Bajo, Batería, Voz) con el índice de módulos y el sello "Estudio IA — Bloque 2".
10. **Opciones / Perfil** — foto, nombre, roles, estilos, notación de acordes, **selector de rol de prueba** (Admin, Director, Coro, Sonido, Proyección…) y restablecer datos de ejemplo.

### Permisos (`lib/roles.ts`)
| Acción | Roles |
|---|---|
| Editar servicios fijos, excepciones, eventos, equipo | Admin, Moderador |
| Asignar equipo / sugerir equitativo | Admin, Moderador, Director |
| Armar lista, crear/editar canciones | Admin, Moderador, Director |
| Ver todo, cargar indisponibilidad propia, Modo Presentación | Todos |

El rol de prueba (`settings.testRole`) reemplaza los roles efectivos del usuario para testear permisos y vistas.

### Migración a Supabase (siguiente paso)
Tablas 1:1 con `types.ts`: `members`, `fixed_services`, `service_exceptions`, `special_events`, `assignments` (PK `occurrence_key`), `unavailabilities`, `sound_teams`, `songs`, `profiles` (settings por usuario autenticado). Activar RLS por `band_id` y reemplazar `db.ts`.

---

## 2. BLOQUE 2 — Arquitectura futura prevista (NO construido todavía)

### 2.1 Academia "Curso Base" + Panel Admin
- Modelos: `Course` → `Module` → `Lesson` (`video | texto | ejercicio | práctica en Estudio`), `Enrollment`, `Progress` (por lección, % y fecha), `Badge`.
- Una ruta por instrumento: Piano, Guitarra, Bajo, Batería, Voz. Las tarjetas actuales de `pages/Course.tsx` leen de `src/data/courses.ts`; en Bloque 2 pasan a `services/courses.ts` (Supabase).
- **Panel Admin** (rol Admin): CRUD de cursos/módulos/lecciones con editor Markdown, subida de medios a Supabase Storage, orden por drag & drop, publicación/borrador, métricas de avance por integrante.
- Cada lección de tipo *práctica* abre el Estudio IA con una canción y una configuración de stems predefinida (p. ej. "Bajo: solo batería + bajo guía al 50 %").

### 2.2 Estudio IA multipista
- **Separación en 6 stems**: voz, batería, bajo, piano/teclas, guitarra, otros. Procesamiento del lado servidor (modelo tipo Demucs/HTDemucs en un worker/cola: Supabase Edge Function → servicio GPU). El cliente solo sube el audio y recibe URLs de stems (OGG/Opus) + metadatos (BPM, tonalidad, beat grid, secciones).
- **Mezclador**: un `AudioBufferSourceNode` por stem → `GainNode` (volumen) → `StereoPannerNode` → `GainNode` maestro → `AnalyserNode` → destino. Mute/solo por stem con el color del instrumento.
- **Secciones (separación gráfica y audible)**: intro, verso, pre-coro, coro, puente, final, detectadas en el servidor y editables. Gráfica: bloques de color sobre la forma de onda. Audible: loop de sección con *crossfade* de 10–20 ms y click de metrónomo opcional.
- **Mashups a tempo**: alinear dos canciones por beat grid; time-stretch sin cambio de tono (SoundTouch/Rubber Band en AudioWorklet) y transposición sincronizada con el transpositor de acordes de `lib/chords.ts`.
- **Visualizadores a 60 FPS**:
  - **HTML5 Canvas 2D + Web Audio API** (`AnalyserNode.getByteFrequencyData` / `getFloatTimeDomainData`).
  - Un único loop `requestAnimationFrame` por canvas; posición de reproducción leída de `AudioContext.currentTime`, **nunca de estado de React**.
  - **Regla dura: no animar notas, barras ni cursores con `useState`/re-render de React.** React solo monta el `<canvas>` y pasa referencias (`useRef`); todo el dibujo es imperativo. Framer Motion queda para UI, no para el visualizador.
  - Canvas con `devicePixelRatio`, *offscreen* para capas estáticas (forma de onda, secciones) y redibujo solo de la capa dinámica (cursor, espectro). Evaluar `OffscreenCanvas` en Worker para dispositivos lentos.
  - Presupuesto: ≤ 4 ms de dibujo por frame en un teléfono de gama media.
- Estructura prevista:
  ```
  src/studio/
    engine/      AudioEngine.ts (contexto, grafo, transporte), StemTrack.ts, timeStretch.worklet.ts
    viz/         Spectrum.ts, Waveform.ts, NoteLane.ts (clases imperativas de Canvas)
    components/  StudioView.tsx, Mixer.tsx, SectionBar.tsx (UI React liviana)
    services/    stems.ts (subida, polling de estado, URLs firmadas)
  ```
- Integración con Bloque 1: desde una canción del Repertorio → "Abrir en Estudio"; desde el Curso Base → lección práctica; desde la lista de un servicio → ensayo individual con stems.
