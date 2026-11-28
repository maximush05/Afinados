import type { Avatar as AvatarT, Member } from '../types';
import { primaryColor } from '../lib/roles';

const initials = (name: string) =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join('');

export function Avatar({ member, avatar, name, size = 40, ring }: { member?: Member | null; avatar?: AvatarT; name?: string; size?: number; ring?: string }) {
  const av = avatar ?? member?.avatar;
  const nm = name ?? member?.name ?? '?';
  const color = ring ?? (member ? primaryColor(member.roles) : '#00F0FF');
  const style = { width: size, height: size, boxShadow: `0 0 0 2px #090A0F, 0 0 0 ${size > 48 ? 3 : 2}px ${color}aa, 0 0 18px -4px ${color}` };

  if (av?.kind === 'photo') return <img src={av.value} alt={nm} className="shrink-0 rounded-full object-cover" style={style} />;
  return (
    <span
      className="inline-flex shrink-0 select-none items-center justify-center rounded-full font-semibold"
      style={{ ...style, background: `radial-gradient(circle at 30% 25%, ${(av?.kind === 'emoji' ? av.bg : color) + '55'}, #10121a 75%)`, fontSize: size * 0.45 }}
      aria-label={nm}
      role="img"
    >
      {av?.kind === 'emoji' ? av.value : <span style={{ fontSize: size * 0.36 }}>{initials(nm)}</span>}
    </span>
  );
}
