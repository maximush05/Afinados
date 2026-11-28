import { AnimatePresence, m } from 'framer-motion';
import { ArrowLeft, ArrowRight, Church, Music2, Sparkles } from 'lucide-react';
import { useState } from 'react';
import type { Avatar as AvatarT, MusicContext, RoleId } from '../types';
import { AvatarPicker } from '../components/AvatarPicker';
import { RolePicker, StylePicker, RoleBadge } from '../components/RoleBadge';
import { Avatar } from '../components/Avatar';
import { EqBars } from '../components/ui';
import { COLORS } from '../lib/roles';
import { navigate } from '../lib/router';
import { useApp } from '../store/AppStore';

const CONTEXTS: { id: MusicContext; label: string; desc: string; icon: typeof Church }[] = [
  { id: 'iglesia', label: 'Adoración / Iglesia', desc: 'Servicios, reuniones y ensayos de alabanza', icon: Church },
  { id: 'general', label: 'Música general', desc: 'Banda, proyectos y shows', icon: Music2 },
  { id: 'ambos', label: 'Las dos cosas', desc: 'Toco en la iglesia y en otros proyectos', icon: Sparkles },
];

export default function Onboarding({ editing }: { editing: boolean }) {
  const { me, actions } = useApp();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(me?.name ?? '');
  const [avatar, setAvatar] = useState<AvatarT>(me?.avatar ?? { kind: 'emoji', value: '🎶', bg: COLORS.voz });
  const [roles, setRoles] = useState<RoleId[]>(me?.roles ?? []);
  const [styles, setStyles] = useState<string[]>(me?.styles ?? []);
  const [context, setContext] = useState<MusicContext>(me?.context ?? 'iglesia');
  const first = name.trim().split(' ')[0];

  const steps = [
    {
      title: editing ? `Hola de nuevo, ${first || 'músico'}` : 'Hola, ¿cómo estás?',
      subtitle: 'Qué bueno tenerte acá. Antes de afinar, contanos cómo te llamás.',
      valid: name.trim().length >= 2,
      body: (
        <input
          autoFocus
          className="input py-4 text-center text-lg"
          placeholder="Tu nombre y apellido"
          value={name}
          onChange={(e) => setName(e.target.value)}
          onKeyDown={(e) => e.key === 'Enter' && name.trim().length >= 2 && setStep(1)}
          maxLength={40}
        />
      ),
    },
    {
      title: `¡Un gusto, ${first}!`,
      subtitle: 'Poné una cara a tu nombre: así el equipo te reconoce en el cronograma.',
      valid: true,
      body: <AvatarPicker value={avatar} onChange={setAvatar} name={name} />,
    },
    {
      title: '¿Qué hacés en el equipo?',
      subtitle: 'Podés elegir más de uno. Lo vas a poder cambiar cuando quieras.',
      valid: roles.length > 0,
      body: <RolePicker value={roles} onChange={setRoles} />,
    },
    {
      title: 'Tu sonido',
      subtitle: '¿Qué estilos te gustan y dónde hacés música?',
      valid: true,
      body: (
        <div className="space-y-6">
          <StylePicker value={styles} onChange={setStyles} />
          <div className="grid gap-2">
            {CONTEXTS.map((c) => {
              const on = context === c.id;
              const Icon = c.icon;
              return (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => setContext(c.id)}
                  className={`flex items-center gap-3 rounded-2xl border p-3 text-left transition ${on ? 'border-voz/60 bg-voz/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06]'}`}
                >
                  <Icon size={20} className={on ? 'text-voz' : 'text-slate-400'} />
                  <span>
                    <span className="block text-sm font-semibold">{c.label}</span>
                    <span className="block text-xs text-slate-400">{c.desc}</span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      ),
    },
    {
      title: '¡Todo afinado!',
      subtitle: 'Así te va a ver el resto del equipo.',
      valid: true,
      body: (
        <div className="glass flex flex-col items-center p-6 text-center">
          <Avatar avatar={avatar} name={name} size={88} />
          <p className="mt-4 font-display text-xl font-bold">{name}</p>
          <div className="mt-3 flex flex-wrap justify-center gap-1.5">
            {roles.map((r) => (
              <RoleBadge key={r} role={r} />
            ))}
          </div>
          {styles.length > 0 && <p className="mt-3 text-sm text-slate-400">{styles.join(' · ')}</p>}
        </div>
      ),
    },
  ];

  const s = steps[step];
  const last = step === steps.length - 1;

  const finish = async () => {
    const payload = { name: name.trim(), avatar, roles, styles, context };
    if (editing && me) {
      await actions.saveMember({ ...me, ...payload }, 'Perfil actualizado');
      navigate('opciones');
    } else {
      await actions.completeOnboarding(payload);
      navigate('inicio');
    }
  };

  return (
    <div className="studio-bg flex min-h-dvh flex-col items-center px-4 py-8">
      <div className="flex w-full max-w-md items-center justify-between">
        <EqBars height={24} />
        <div className="flex gap-1.5" aria-label={`Paso ${step + 1} de ${steps.length}`}>
          {steps.map((_, i) => (
            <span key={i} className={`h-1.5 rounded-full transition-all ${i === step ? 'w-6 bg-voz' : i < step ? 'w-1.5 bg-voz/60' : 'w-1.5 bg-white/15'}`} />
          ))}
        </div>
        {editing ? (
          <button className="text-sm text-slate-400 hover:text-white" onClick={() => navigate('opciones')}>
            Cancelar
          </button>
        ) : (
          <span className="w-14" />
        )}
      </div>

      <div className="flex w-full max-w-md flex-1 flex-col justify-center py-8">
        <AnimatePresence mode="wait">
          <m.div key={step} initial={{ opacity: 0, x: 24 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -24 }} transition={{ duration: 0.22 }}>
            <h1 className="text-center text-3xl font-bold sm:text-4xl">
              {step === 0 && !editing ? (
                <>
                  Hola, <span className="text-voz text-glow">¿cómo estás?</span>
                </>
              ) : (
                s.title
              )}
            </h1>
            <p className="mx-auto mt-3 max-w-sm text-center text-slate-400">{s.subtitle}</p>
            <div className="mt-8">{s.body}</div>
          </m.div>
        </AnimatePresence>
      </div>

      <div className="safe-bottom flex w-full max-w-md gap-3">
        {step > 0 && (
          <button className="btn-ghost" onClick={() => setStep(step - 1)} aria-label="Anterior">
            <ArrowLeft size={18} />
          </button>
        )}
        <button className="btn-primary flex-1 py-3.5 text-base" disabled={!s.valid} onClick={() => (last ? finish() : setStep(step + 1))}>
          {last ? (editing ? 'Guardar cambios' : 'Entrar a Afinados') : 'Continuar'}
          {!last && <ArrowRight size={18} />}
        </button>
      </div>
    </div>
  );
}
