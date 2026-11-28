import { AnimatePresence, m } from 'framer-motion';
import { CalendarDays, GraduationCap, Home, Library, Menu, Settings2, Users, X, FlaskConical } from 'lucide-react';
import { useEffect, useState, type ReactNode } from 'react';
import { href } from '../lib/router';
import { ROLES } from '../lib/roles';
import { useApp } from '../store/AppStore';
import { Avatar } from './Avatar';
import { EqBars } from './ui';

const NAV = [
  { id: 'inicio', label: 'Inicio', desc: 'Tu próximo servicio', icon: Home, color: '#00F0FF' },
  { id: 'servicios', label: 'Servicios', desc: 'Calendario y cronograma', icon: CalendarDays, color: '#A855F7' },
  { id: 'repertorio', label: 'Repertorio', desc: 'Canciones y acordes', icon: Library, color: '#10B981' },
  { id: 'equipo', label: 'Banda / Cabina', desc: 'Integrantes y bloques', icon: Users, color: '#FF3B5C' },
  { id: 'curso', label: 'Curso Base', desc: 'Vista previa · Estudio IA', icon: GraduationCap, color: '#FACC15' },
  { id: 'opciones', label: 'Opciones', desc: 'Perfil y rol de prueba', icon: Settings2, color: '#3B82F6' },
];

const ALIASES: Record<string, string> = { servicio: 'servicios', cancion: 'repertorio', '': 'inicio' };

function Logo() {
  return (
    <a href={href('inicio')} className="flex items-center gap-2.5">
      <EqBars height={22} />
      <span className="font-display text-xl font-bold tracking-tight">Afinados</span>
    </a>
  );
}

function NavList({ active, onNavigate }: { active: string; onNavigate?: () => void }) {
  return (
    <nav className="space-y-1">
      {NAV.map((n, i) => {
        const on = n.id === active;
        const Icon = n.icon;
        return (
          <m.a
            key={n.id}
            href={href(n.id)}
            onClick={onNavigate}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.04 * i }}
            className={`group flex items-center gap-3 rounded-2xl px-3 py-3 transition ${on ? 'bg-white/[0.07]' : 'hover:bg-white/[0.04]'}`}
            aria-current={on ? 'page' : undefined}
          >
            <span
              className="flex h-10 w-10 items-center justify-center rounded-xl border transition"
              style={{ color: n.color, borderColor: on ? n.color + '66' : 'rgba(255,255,255,0.08)', background: on ? n.color + '1a' : 'transparent', boxShadow: on ? `0 0 18px -6px ${n.color}` : undefined }}
            >
              <Icon size={19} />
            </span>
            <span className="min-w-0">
              <span className={`block text-[15px] font-semibold ${on ? 'text-white' : 'text-slate-200'}`}>{n.label}</span>
              <span className="block truncate text-xs text-slate-500">{n.desc}</span>
            </span>
          </m.a>
        );
      })}
    </nav>
  );
}

function UserCard({ onNavigate }: { onNavigate?: () => void }) {
  const { me, data } = useApp();
  if (!me) return null;
  return (
    <a href={href('opciones')} onClick={onNavigate} className="glass flex items-center gap-3 p-3">
      <Avatar member={me} size={40} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{me.name}</span>
        <span className="block truncate text-xs text-slate-400">{me.roles.map((r) => ROLES[r].short).join(' · ') || 'Sin rol'}</span>
      </span>
      {data.settings.testRole && (
        <span className="flex items-center gap-1 rounded-full bg-piano/15 px-2 py-1 text-[10px] font-semibold text-piano" title="Rol de prueba activo">
          <FlaskConical size={11} /> {ROLES[data.settings.testRole].short}
        </span>
      )}
    </a>
  );
}

export function Layout({ route, children }: { route: string[]; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const { me, data } = useApp();
  const active = ALIASES[route[0] ?? ''] ?? route[0];

  useEffect(() => setOpen(false), [route.join('/')]);

  return (
    <div className="studio-bg min-h-dvh">
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 flex-col border-r border-white/5 bg-ink/60 p-5 backdrop-blur-xl lg:flex">
        <div className="mb-8 px-2">
          <Logo />
        </div>
        <NavList active={active} />
        <div className="mt-auto">
          <UserCard />
        </div>
      </aside>

      {/* Header mobile */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-white/5 bg-ink/70 px-4 py-3 backdrop-blur-xl lg:hidden">
        <button className="icon-btn" onClick={() => setOpen(true)} aria-label="Abrir menú" aria-expanded={open}>
          <Menu size={20} />
        </button>
        <Logo />
        <a href={href('opciones')} aria-label="Perfil" className="relative">
          <Avatar member={me} size={36} />
          {data.settings.testRole && <span className="absolute -right-0.5 -top-0.5 h-3 w-3 rounded-full border-2 border-ink bg-piano" />}
        </a>
      </header>

      {/* Drawer mobile */}
      <AnimatePresence>
        {open && (
          <div className="fixed inset-0 z-40 lg:hidden">
            <m.div className="absolute inset-0 bg-black/60 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={() => setOpen(false)} />
            <m.aside
              className="glass-strong absolute inset-y-0 left-0 flex w-[86%] max-w-xs flex-col p-5"
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 32, stiffness: 340 }}
              aria-label="Menú principal"
            >
              <div className="mb-6 flex items-center justify-between">
                <Logo />
                <button className="icon-btn" onClick={() => setOpen(false)} aria-label="Cerrar menú">
                  <X size={20} />
                </button>
              </div>
              <NavList active={active} onNavigate={() => setOpen(false)} />
              <div className="safe-bottom mt-auto pt-4">
                <UserCard onNavigate={() => setOpen(false)} />
              </div>
            </m.aside>
          </div>
        )}
      </AnimatePresence>

      <main className="lg:pl-72">
        <AnimatePresence mode="wait">
          <m.div
            key={route.join('/')}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="mx-auto w-full max-w-5xl px-4 pb-24 pt-5 sm:px-6 lg:pt-10"
          >
            {children}
          </m.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
