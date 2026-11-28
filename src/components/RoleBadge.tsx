import type { RoleId } from '../types';
import { ROLES, ROLE_GROUPS } from '../lib/roles';
import { Check } from 'lucide-react';

export function RoleBadge({ role, small }: { role: RoleId; small?: boolean }) {
  const r = ROLES[role];
  return (
    <span
      className={`inline-flex items-center rounded-full border font-medium ${small ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'}`}
      style={{ color: r.color, borderColor: r.color + '44', background: r.color + '14' }}
    >
      {small ? r.short : r.label}
    </span>
  );
}

export function Chip({ active, color = '#00F0FF', onClick, children }: { active: boolean; color?: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className="chip"
      style={
        active
          ? { color, borderColor: color + '88', background: color + '1f', boxShadow: `0 0 16px -6px ${color}` }
          : { color: '#94a3b8', borderColor: 'rgba(255,255,255,0.1)', background: 'rgba(255,255,255,0.03)' }
      }
    >
      {active && <Check size={12} />}
      {children}
    </button>
  );
}

const GROUP_HINT: Record<string, string> = {
  Gestión: 'Administra la banda y la cabina',
  Voces: 'Dirige o canta',
  Músico: 'Elegí tu instrumento',
  Sonido: 'Titular o Auxiliar',
  Proyección: 'Letras y pantallas',
};

export function RolePicker({ value, onChange }: { value: RoleId[]; onChange: (r: RoleId[]) => void }) {
  const toggle = (r: RoleId) => onChange(value.includes(r) ? value.filter((x) => x !== r) : [...value, r]);
  return (
    <div className="space-y-4">
      {ROLE_GROUPS.map((g) => (
        <div key={g.group}>
          <div className="mb-2 flex items-baseline justify-between">
            <span className="text-sm font-semibold">{g.group}</span>
            <span className="text-xs text-slate-500">{GROUP_HINT[g.group]}</span>
          </div>
          <div className="flex flex-wrap gap-2">
            {g.roles.map((r) => (
              <Chip key={r} active={value.includes(r)} color={ROLES[r].color} onClick={() => toggle(r)}>
                {g.group === 'Sonido' ? ROLES[r].label.replace('Sonido ', '') : ROLES[r].label}
              </Chip>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

export const STYLES = ['Adoración', 'Gospel', 'Pop', 'Rock', 'Folklore', 'Jazz', 'Soul', 'Funk', 'Latino', 'Indie', 'Clásica', 'Electrónica'];

export function StylePicker({ value, onChange }: { value: string[]; onChange: (s: string[]) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {STYLES.map((s) => (
        <Chip key={s} active={value.includes(s)} color="#A855F7" onClick={() => onChange(value.includes(s) ? value.filter((x) => x !== s) : [...value, s])}>
          {s}
        </Chip>
      ))}
    </div>
  );
}
