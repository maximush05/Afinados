import { m } from 'framer-motion';
import { Pencil, Plus, SlidersHorizontal, Trash2, Users } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { Member, RoleId, SoundTeam } from '../types';
import { Avatar } from '../components/Avatar';
import { AvatarPicker } from '../components/AvatarPicker';
import { RoleBadge, RolePicker } from '../components/RoleBadge';
import { Card, Field, Modal, PageHeader, stagger } from '../components/ui';
import { COLORS, ROLES, ROLE_GROUPS, canManage } from '../lib/roles';
import { useApp } from '../store/AppStore';

type Filter = 'todos' | 'Voces' | 'Músico' | 'Sonido' | 'Proyección' | 'Gestión';

export default function Team() {
  const { data, roles, me, actions } = useApp();
  const admin = canManage(roles);
  const [filter, setFilter] = useState<Filter>('todos');
  const [edit, setEdit] = useState<Member | 'new' | null>(null);
  const [teamEdit, setTeamEdit] = useState<SoundTeam | 'new' | null>(null);

  const groupRoles = (g: Filter): RoleId[] => (g === 'todos' ? [] : ROLE_GROUPS.find((x) => x.group === g)!.roles);
  const list = data.members
    .filter((mm) => filter === 'todos' || mm.roles.some((r) => groupRoles(filter).includes(r)))
    .sort((a, b) => a.name.localeCompare(b.name));

  return (
    <>
      <PageHeader
        title="Banda / Cabina"
        subtitle={`${data.members.length} integrantes · ${data.soundTeams.length} bloques de sonido`}
        icon={<Users className="text-bateria" />}
        action={
          admin && (
            <button className="btn-primary px-3" onClick={() => setEdit('new')}>
              <Plus size={16} /> <span className="hidden sm:inline">Integrante</span>
            </button>
          )
        }
      />

      <div className="no-scrollbar -mx-4 mb-5 flex gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {(['todos', 'Voces', 'Músico', 'Sonido', 'Proyección', 'Gestión'] as Filter[]).map((f) => (
          <button key={f} onClick={() => setFilter(f)} className={`chip shrink-0 ${filter === f ? 'border-voz/60 bg-voz/10 text-voz' : 'border-white/10 text-slate-400'}`}>
            {f === 'todos' ? 'Todos' : f === 'Músico' ? 'Músicos' : f}
          </button>
        ))}
      </div>

      <m.div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-3" variants={stagger.container} initial="hidden" animate="show" key={filter}>
        {list.map((mem) => (
          <m.div key={mem.id} variants={stagger.item} className="glass flex items-center gap-3 p-3">
            <Avatar member={mem} size={44} />
            <div className="min-w-0 flex-1">
              <p className="truncate font-semibold">
                {mem.name} {mem.id === me?.id && <span className="text-xs text-voz">(vos)</span>}
              </p>
              <div className="mt-1 flex flex-wrap gap-1">
                {mem.roles.map((r) => (
                  <RoleBadge key={r} role={r} small />
                ))}
              </div>
            </div>
            {admin && (
              <button className="icon-btn h-9 w-9" aria-label={`Editar ${mem.name}`} onClick={() => setEdit(mem)}>
                <Pencil size={15} />
              </button>
            )}
          </m.div>
        ))}
      </m.div>

      <section className="mt-10">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="flex items-center gap-2 text-lg font-semibold">
            <SlidersHorizontal size={18} className="text-tech" /> Bloques de Sonido
          </h2>
          {admin && (
            <button className="btn-ghost px-3 py-2 text-xs" onClick={() => setTeamEdit('new')}>
              <Plus size={14} /> Nuevo bloque
            </button>
          )}
        </div>
        <p className="mb-3 text-sm text-slate-400">Titular + Auxiliar rotan juntos como una unidad en el cronograma equitativo.</p>
        <div className="grid gap-2.5 sm:grid-cols-2">
          {data.soundTeams.map((t) => {
            const ti = data.members.find((x) => x.id === t.titularId);
            const au = data.members.find((x) => x.id === t.auxiliarId);
            return (
              <Card key={t.id} className="flex items-center gap-3" glow={COLORS.tech}>
                <div className="flex -space-x-3">
                  <Avatar member={ti} size={40} />
                  <Avatar member={au} size={40} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-tech">{t.name}</p>
                  <p className="truncate text-xs text-slate-400">
                    Titular: {ti?.name ?? '—'} · Auxiliar: {au?.name ?? '—'}
                  </p>
                </div>
                {admin && (
                  <>
                    <button className="icon-btn h-9 w-9" aria-label="Editar bloque" onClick={() => setTeamEdit(t)}>
                      <Pencil size={15} />
                    </button>
                    <button className="icon-btn h-9 w-9 text-bateria" aria-label="Eliminar bloque" onClick={() => confirm(`¿Eliminar ${t.name}?`) && actions.removeSoundTeam(t.id)}>
                      <Trash2 size={15} />
                    </button>
                  </>
                )}
              </Card>
            );
          })}
        </div>
      </section>

      <MemberModal open={!!edit} onClose={() => setEdit(null)} member={edit && edit !== 'new' ? edit : undefined} />
      <SoundTeamModal open={!!teamEdit} onClose={() => setTeamEdit(null)} team={teamEdit && teamEdit !== 'new' ? teamEdit : undefined} />
    </>
  );
}

function MemberModal({ open, onClose, member }: { open: boolean; onClose: () => void; member?: Member }) {
  const { actions, me } = useApp();
  const blank = { name: '', avatar: { kind: 'emoji', value: '🎶', bg: COLORS.voz } as Member['avatar'], roles: [] as RoleId[], styles: [] as string[], context: 'iglesia' as const };
  const [f, setF] = useState<Omit<Member, 'id' | 'createdAt'> & Partial<Member>>(member ?? blank);
  useEffect(() => setF(member ?? blank), [member, open]); // eslint-disable-line react-hooks/exhaustive-deps

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={member ? 'Editar integrante' : 'Nuevo integrante'}
      footer={
        <>
          {member && member.id !== me?.id && (
            <button
              className="btn-danger"
              aria-label="Eliminar integrante"
              onClick={async () => {
                if (!confirm(`¿Eliminar a ${member.name}? Se quita de todos los cronogramas.`)) return;
                await actions.removeMember(member.id);
                onClose();
              }}
            >
              <Trash2 size={16} />
            </button>
          )}
          <button className="btn-ghost flex-1" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn-primary flex-1"
            disabled={!f.name.trim() || f.roles.length === 0}
            onClick={async () => {
              await actions.saveMember(f);
              onClose();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <div className="mb-5">
        <AvatarPicker value={f.avatar} onChange={(avatar) => setF({ ...f, avatar })} name={f.name} />
      </div>
      <Field label="Nombre">
        <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <p className="label">Roles</p>
      <RolePicker value={f.roles} onChange={(roles) => setF({ ...f, roles })} />
    </Modal>
  );
}

function SoundTeamModal({ open, onClose, team }: { open: boolean; onClose: () => void; team?: SoundTeam }) {
  const { actions, data } = useApp();
  const [f, setF] = useState<Omit<SoundTeam, 'id'> & { id?: string }>(team ?? { name: `Bloque ${String.fromCharCode(65 + data.soundTeams.length)}`, titularId: '', auxiliarId: '' });
  useEffect(() => setF(team ?? { name: `Bloque ${String.fromCharCode(65 + data.soundTeams.length)}`, titularId: '', auxiliarId: '' }), [team, open, data.soundTeams.length]);
  const titulares = data.members.filter((x) => x.roles.includes('sonido_titular'));
  const auxiliares = data.members.filter((x) => x.roles.includes('sonido_auxiliar') && x.id !== f.titularId);

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={team ? 'Editar bloque de sonido' : 'Nuevo bloque de sonido'}
      footer={
        <>
          <button className="btn-ghost flex-1" onClick={onClose}>
            Cancelar
          </button>
          <button
            className="btn-primary flex-1"
            disabled={!f.titularId || !f.auxiliarId}
            onClick={async () => {
              await actions.saveSoundTeam(f);
              onClose();
            }}
          >
            Guardar
          </button>
        </>
      }
    >
      <Field label="Nombre del bloque">
        <input className="input" value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} />
      </Field>
      <Field label={ROLES.sonido_titular.label}>
        <select className="input" value={f.titularId} onChange={(e) => setF({ ...f, titularId: e.target.value })}>
          <option value="">Elegir…</option>
          {titulares.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </Field>
      <Field label={ROLES.sonido_auxiliar.label}>
        <select className="input" value={f.auxiliarId} onChange={(e) => setF({ ...f, auxiliarId: e.target.value })}>
          <option value="">Elegir…</option>
          {auxiliares.map((x) => (
            <option key={x.id} value={x.id}>
              {x.name}
            </option>
          ))}
        </select>
      </Field>
    </Modal>
  );
}
