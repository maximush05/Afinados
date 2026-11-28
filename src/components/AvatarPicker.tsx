import { Camera } from 'lucide-react';
import { useRef } from 'react';
import type { Avatar as AvatarT } from '../types';
import { fileToAvatar } from '../lib/image';
import { COLORS } from '../lib/roles';
import { Avatar } from './Avatar';

const EMOJIS = ['🎤', '🎹', '🎸', '🥁', '🎻', '🎺', '🎧', '🎛️', '📽️', '🎶', '🙌', '✨'];
const BGS = [COLORS.voz, COLORS.piano, COLORS.guitarra, COLORS.bajo, COLORS.bateria, COLORS.tech];

export function AvatarPicker({ value, onChange, name }: { value: AvatarT; onChange: (a: AvatarT) => void; name: string }) {
  const input = useRef<HTMLInputElement>(null);
  const bg = value.kind === 'emoji' ? value.bg : COLORS.voz;

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start">
      <div className="relative">
        <Avatar avatar={value} name={name || 'Vos'} size={96} ring={bg} />
        <button
          type="button"
          className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full bg-voz text-ink shadow-lg"
          onClick={() => input.current?.click()}
          aria-label="Subir foto"
        >
          <Camera size={16} />
        </button>
        <input
          ref={input}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={async (e) => {
            const f = e.target.files?.[0];
            if (f) onChange({ kind: 'photo', value: await fileToAvatar(f) });
            e.target.value = '';
          }}
        />
      </div>
      <div className="flex-1">
        <p className="mb-2 text-center text-xs text-slate-400 sm:text-left">Subí una foto o elegí un avatar</p>
        <div className="grid grid-cols-6 gap-2">
          {EMOJIS.map((em) => (
            <button
              key={em}
              type="button"
              onClick={() => onChange({ kind: 'emoji', value: em, bg })}
              className={`flex aspect-square items-center justify-center rounded-xl border text-xl transition ${
                value.kind === 'emoji' && value.value === em ? 'border-voz/70 bg-voz/10' : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.07]'
              }`}
              aria-label={`Avatar ${em}`}
            >
              {em}
            </button>
          ))}
        </div>
        <div className="mt-3 flex justify-center gap-2 sm:justify-start">
          {BGS.map((c) => (
            <button
              key={c}
              type="button"
              aria-label="Color de fondo"
              onClick={() => onChange({ kind: 'emoji', value: value.kind === 'emoji' ? value.value : '🎶', bg: c })}
              className="h-7 w-7 rounded-full border-2 transition"
              style={{ background: c, borderColor: value.kind === 'emoji' && value.bg === c ? '#fff' : 'transparent', boxShadow: `0 0 12px -2px ${c}` }}
            />
          ))}
        </div>
      </div>
    </div>
  );
}
