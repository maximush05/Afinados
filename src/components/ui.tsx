import { AnimatePresence, m } from 'framer-motion';
import { X } from 'lucide-react';
import { useEffect, type ReactNode } from 'react';

export function Card({ children, className = '', glow }: { children: ReactNode; className?: string; glow?: string }) {
  return (
    <div className={`glass p-4 ${className}`} style={glow ? { boxShadow: `0 0 0 1px ${glow}22, 0 18px 50px -24px ${glow}66` } : undefined}>
      {children}
    </div>
  );
}

export function PageHeader({ title, subtitle, action, icon }: { title: string; subtitle?: string; action?: ReactNode; icon?: ReactNode }) {
  return (
    <div className="mb-5 flex items-start justify-between gap-3">
      <div className="min-w-0">
        <h1 className="flex items-center gap-2 text-2xl font-bold sm:text-3xl">
          {icon}
          {title}
        </h1>
        {subtitle && <p className="mt-1 text-sm text-slate-400">{subtitle}</p>}
      </div>
      {action && <div className="shrink-0">{action}</div>}
    </div>
  );
}

export function Tabs<T extends string>({ value, onChange, tabs }: { value: T; onChange: (v: T) => void; tabs: { id: T; label: string; icon?: ReactNode; hidden?: boolean }[] }) {
  return (
    <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0" role="tablist">
      {tabs
        .filter((t) => !t.hidden)
        .map((t) => {
          const active = t.id === value;
          return (
            <button
              key={t.id}
              role="tab"
              aria-selected={active}
              onClick={() => onChange(t.id)}
              className={`relative flex shrink-0 items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                active ? 'bg-white/10 text-white' : 'text-slate-400 hover:bg-white/5 hover:text-slate-200'
              }`}
            >
              {t.icon}
              {t.label}
              {active && <span className="absolute inset-x-4 -bottom-px h-0.5 rounded-full bg-voz shadow-[0_0_10px_#00F0FF]" />}
            </button>
          );
        })}
    </div>
  );
}

export function Modal({ open, onClose, title, children, footer }: { open: boolean; onClose: () => void; title: string; children: ReactNode; footer?: ReactNode }) {
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      window.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);

  return (
    <AnimatePresence>
      {open && (
        <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-6">
          <m.div className="absolute inset-0 bg-black/70 backdrop-blur-sm" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} onClick={onClose} />
          <m.div
            role="dialog"
            aria-modal="true"
            aria-label={title}
            className="glass-strong relative flex max-h-[92dvh] w-full flex-col rounded-t-3xl sm:max-w-lg sm:rounded-3xl"
            initial={{ y: 40, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 40, opacity: 0 }}
            transition={{ type: 'spring', damping: 30, stiffness: 380 }}
          >
            <div className="flex items-center justify-between border-b border-white/5 px-5 py-4">
              <h2 className="text-lg font-semibold">{title}</h2>
              <button className="icon-btn h-9 w-9" onClick={onClose} aria-label="Cerrar">
                <X size={18} />
              </button>
            </div>
            <div className="overflow-y-auto px-5 py-4">{children}</div>
            {footer && <div className="safe-bottom flex gap-2 border-t border-white/5 px-5 pt-3">{footer}</div>}
          </m.div>
        </div>
      )}
    </AnimatePresence>
  );
}

export function Field({ label, children, hint }: { label: string; children: ReactNode; hint?: string }) {
  return (
    <label className="mb-4 block">
      <span className="label">{label}</span>
      {children}
      {hint && <span className="mt-1 block text-xs text-slate-500">{hint}</span>}
    </label>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text?: string; action?: ReactNode }) {
  return (
    <div className="glass flex flex-col items-center px-6 py-10 text-center">
      <div className="mb-3 text-slate-500">{icon}</div>
      <p className="font-semibold">{title}</p>
      {text && <p className="mt-1 max-w-sm text-sm text-slate-400">{text}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function Toast({ message }: { message: string | null }) {
  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-6 z-[60] flex justify-center px-4" aria-live="polite">
      <AnimatePresence>
        {message && (
          <m.div
            key={message}
            initial={{ y: 20, opacity: 0, scale: 0.96 }}
            animate={{ y: 0, opacity: 1, scale: 1 }}
            exit={{ y: 10, opacity: 0 }}
            className="glass-strong rounded-2xl px-4 py-3 text-sm font-medium shadow-[0_10px_40px_-10px_#00F0FF55]"
          >
            {message}
          </m.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/** Ecualizador decorativo en CSS puro (sin estado de React). */
export function EqBars({ colors = ['#00F0FF', '#A855F7', '#FF3B5C', '#FACC15', '#10B981'], height = 20 }: { colors?: string[]; height?: number }) {
  return (
    <span className="inline-flex items-end gap-[3px]" style={{ height }} aria-hidden>
      {colors.map((c, i) => (
        <span
          key={i}
          className="w-[3px] origin-bottom animate-eq rounded-full"
          style={{ height: '100%', background: c, boxShadow: `0 0 8px ${c}`, animationDelay: `${i * 0.13}s`, animationDuration: `${0.9 + (i % 3) * 0.25}s` }}
        />
      ))}
    </span>
  );
}

export const stagger = {
  container: { hidden: {}, show: { transition: { staggerChildren: 0.05 } } },
  item: { hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0, transition: { duration: 0.25 } } },
};
