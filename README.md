# Afinados 🎚️

Aplicación web Mobile-First y Desktop para músicos, bandas y equipos de adoración/cabina.
Estética de estudio moderno — *"ver el sonido"*.

**Stack:** Vite · React 18 · TypeScript · Tailwind CSS · Framer Motion · Lucide Icons.
Arquitectura y reglas del proyecto: ver [`CLAUDE.md`](./CLAUDE.md).

## Desarrollo

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # typecheck + build de producción en dist/
```

## Deploy en Vercel

1. Subí el repositorio a GitHub.
2. En Vercel: **Add New → Project →** importá el repo. Preset **Vite** (detectado automáticamente; `vercel.json` ya incluido).
3. Cada push a `main` despliega solo.

## Datos

Hoy todo se guarda en `localStorage` con datos de ejemplo realistas (letras originales).
La UI solo habla con `src/services/*`, que es asíncrono: para migrar a Supabase se reemplaza `src/services/db.ts`.
En **Opciones** podés cambiar el **rol de prueba** (Admin, Director, Coro, Sonido, Proyección…) y restablecer los datos de ejemplo.
