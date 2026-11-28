import { FlaskConical, LogOut, RefreshCcw, Repeat, Save, Settings2, UserX } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Member, Notation } from '../types';
import { AvatarPicker } from '../components/AvatarPicker';
import { RolePicker, StylePicker } from '../components/RoleBadge';
import { Card, Field, PageHeader } from '../components/ui';
import { ROLES, TEST_ROLES, canManage } from '../lib/roles';
import { formatDateShort, todayISO } from '../lib/dates';
import { scopeLabel } from '../lib/equity';
import { href, navigate } from '../lib/router';
import { useApp } from '../store/AppStore';

export default function Profile() {
  const { me, data, actions, roles, getOccurrence } = useApp();
  const [f, setF] = useState<Member | null>(me);
  useEffect(() => setF(me), [me]);
  if (!me || !f) return null;

  const dirty = JSON.stringify(f) !== JSON.stringify(me);
  const testRole = data.settings.testRole;
  const myUnav = data.unavailabilities
    .filter((u) => u.memberId === me.id)
    .map((u) => ({ u, occ: getOccurrence(u.occurrenceKey) }))
    .filter((x) => x.occ && x.occ.date >= todayISO())
    .sort((a, b) => a.occ!.date.localeCompare(b.occ!.date));

  return (
    <>
      <PageHeader title="Opciones" subtitle="Tu perfil y preferencias" icon={<Settings2 className="text-tech" />} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)]">
        <div className="space-y-5">
          <Card>
            <h2 className="mb-4 font-semibold">Perfil</h2>
            <div className="mb-5">
              <AvatarPicker value={f.avatar} onChange={(avatar) => setF({ ...f, avatar })} name={f.name} />
            </div>
            <Field label="Nombre">
              <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
            </Field>
            <p className="label">Rol e instrumento</p>
            <RolePicker value={f.roles} onChange={(r) => setF({ ...f, roles: r })} />
            <p className="label mt-5">Estilos musicales</p>
            <StylePicker value={f.styles} onChange={(styles) => setF({ ...f, styles })} />
            <Field label="Contexto">
              <select className="input mt-1" value={f.context} onChange={(e) => setF({ ...f, context: e.target.value as Member['context'] })}>
                <option value="iglesia">Adoración / Iglesia</option>
                <option value="general">Música general</option>
                <option value="ambos">Las dos cosas</option>
              </select>
            </Field>
            <div className="flex flex-wrap gap-2">
              <button className="btn-primary" disabled={!dirty || !f.name.trim() || f.roles.length === 0} onClick={() => actions.saveMember(f, 'Perfil actualizado')}>
                <Save size={16} /> Guardar cambios
              </button>
              <a className="btn-ghost" href={href('bienvenida')}>
                <Repeat size={16} /> Repetir bienvenida
              </a>
            </div>
          </Card>

          <Card>
            <h2 className="mb-3 flex items-center gap-2 font-semibold">
              <UserX size={18} className="text-bateria" /> Mis indisponibilidades
            </h2>
            {myUnav.length === 0 && <p className="text-sm text-slate-500">No cargaste ninguna. Podés hacerlo desde el detalle de cada servicio.</p>}
            <div className="space-y-2">
              {myUnav.map(({ u, occ }) => (
                <a key={u.id} href={href('servicio', u.occurrenceKey)} className="flex items-center justify-between rounded-xl bg-white/[0.03] p-2.5 text-sm hover:bg-white/[0.06]">
                  <span>
                    <span className="block font-medium">{occ!.name}</span>
                    <span className="text-xs text-slate-400">{formatDateShort(occ!.date)}</span>
                  </span>
                  <span className="text-xs text-bateria">{scopeLabel[u.scope]}</span>
                </a>
              ))}
            </div>
          </Card>
        </div>

        <div className="space-y-5">
          <Card glow="#FACC15">
            <h2 className="mb-1 flex items-center gap-2 font-semibold">
              <FlaskConical size={18} className="text-piano" /> Rol de prueba
            </h2>
            <p className="mb-4 text-sm text-slate-400">Probá la app como otro rol: cambian los permisos y la vista por defecto del Modo Presentación.</p>
            <div className="grid grid-cols-2 gap-2">
              <button
                className={`rounded-xl border px-3 py-2.5 text-left text-sm transition ${!testRole ? 'border-white/40 bg-white/10' : 'border-white/10 hover:bg-white/5'}`}
                onClick={() => actions.saveSettings({ testRole: null })}
              >
                <span className="block font-semibold">Mis roles reales</span>
                <span className="text-[11px] text-slate-400">{me.roles.map((r) => ROLES[r].short).join(', ') || '—'}</span>
              </button>
              {TEST_ROLES.map((r) => {
                const on = testRole === r;
                const c = ROLES[r].color;
                return (
                  <button
                    key={r}
                    onClick={() => actions.saveSettings({ testRole: r })}
                    className="rounded-xl border px-3 py-2.5 text-left text-sm font-semibold transition"
                    style={on ? { borderColor: c, background: c + '1f', color: c, boxShadow: `0 0 20px -8px ${c}` } : { borderColor: 'rgba(255,255,255,0.1)' }}
                  >
                    {ROLES[r].label}
                  </button>
                );
              })}
            </div>
            <p className="mt-3 text-xs text-slate-500">Permisos activos: {canManage(roles) ? 'gestión completa' : roles.includes('director') ? 'equipo, lista y canciones' : 'lectura e indisponibilidad propia'}.</p>
          </Card>

          <Card>
            <h2 className="mb-4 font-semibold">Preferencias</h2>
            <Field label="Notación de acordes">
              <div className="grid grid-cols-2 gap-2">
                {(['americana', 'latina'] as Notation[]).map((n) => (
                  <button
                    key={n}
                    className={`rounded-xl border px-3 py-2.5 text-sm ${data.settings.notation === n ? 'border-guitarra/60 bg-guitarra/10 text-guitarra' : 'border-white/10 text-slate-300'}`}
                    onClick={() => actions.saveSettings({ notation: n })}
                  >
                    {n === 'americana' ? 'Americana (C D E)' : 'Latina (Do Re Mi)'}
                  </button>
                ))}
              </div>
            </Field>
            {canManage(roles) && (
              <Field label="Voces de coro por servicio" hint="Usado por “Sugerir equipo equitativo”">
                <input
                  type="number"
                  min={0}
                  max={8}
                  className="input"
                  value={data.settings.coroSize}
                  onChange={(e) => actions.saveSettings({ coroSize: Math.max(0, Math.min(8, Number(e.target.value))) })}
                />
              </Field>
            )}
          </Card>

          <Card>
            <h2 className="mb-3 font-semibold">Datos</h2>
            <p className="mb-4 text-sm text-slate-400">Los datos se guardan en este navegador. Pronto se sincronizan en la nube con Supabase.</p>
            <div className="flex flex-col gap-2">
              <button className="btn-ghost justify-start" onClick={() => confirm('¿Restablecer los datos de ejemplo? Se mantiene tu perfil.') && actions.resetDemo()}>
                <RefreshCcw size={16} /> Restablecer datos de ejemplo
              </button>
              <button
                className="btn-ghost justify-start"
                onClick={async () => {
                  await actions.logout();
                  navigate('inicio');
                }}
              >
                <LogOut size={16} /> Entrar como otra persona
              </button>
            </div>
          </Card>
        </div>
      </div>
    </>
  );
}
