import type { Character } from '../../types/index.ts';
import { ModularAvatarSVG } from '../avatar/ModularAvatarSVG.tsx';

const INK = '#3A2D28', SAGE = '#6E9B97', BATA = '#C95B42', OKER = '#E5B356', KREM = '#F4F1E8';

function scene(c: Character) {
  if (c.age < 4) return <><path d="M20 70h90l-10 36H30z" fill={OKER} /><path d="M20 70q0-40 45-40v40z" fill={SAGE} /><circle cx="275" cy="35" r="16" fill={KREM} /></>;
  if (c.age < 12) return <><path d="M15 110V55l45-28 45 28v55z" fill={KREM} /><path d="M10 58l50-32 50 32" fill={BATA} /><rect x="48" y="78" width="24" height="32" fill={SAGE} /><circle cx="270" cy="85" r="20" fill={OKER} /></>;
  if (c.age < 18 || c.education.isEnrolled) return <><rect x="20" y="30" width="90" height="55" rx="4" fill={SAGE} /><path d="M32 48h60M32 62h40" stroke={KREM} /><path d="M230 95h70v-14h-70zM240 81h55V67h-55z" fill={BATA} /></>;
  if (c.age >= 60) return <><path d="M245 110V65" /><circle cx="245" cy="50" r="30" fill={SAGE} /><path d="M25 110V60h55v30H25M80 90v20" fill="none" /><circle cx="55" cy="35" r="14" fill={OKER} /></>;
  if (c.career) return <><rect x="20" y="75" width="95" height="10" fill={BATA} /><path d="M30 85v25M105 85v25" /><rect x="40" y="45" width="45" height="30" rx="3" fill={SAGE} /><rect x="235" y="40" width="65" height="70" fill={KREM} /><path d="M248 55h12M275 55h12M248 75h12M275 75h12" stroke={OKER} strokeWidth="9" /></>;
  return <><path d="M0 110q90-60 180 0 70-45 140 0z" fill={SAGE} /><circle cx="260" cy="35" r="18" fill={OKER} /><path d="M55 110V60M40 66h40l8 8-8 8H40z" fill={BATA} /></>;
}

/** Latar mengikuti babak hidup; tokohnya avatar pilihan pemain sendiri. */
export function StoryArt({ c, year, bad }: { c: Character; year: number; bad?: boolean }) {
  return (
    <div className="relative h-32 shrink-0 overflow-hidden rounded-xl" style={{ background: bad ? '#E9C9BE' : '#DDE8DF' }}>
      <svg viewBox="0 0 320 120" preserveAspectRatio="xMidYMax slice" className="absolute inset-0 h-full w-full" stroke={INK} strokeWidth="3" strokeLinejoin="round" aria-hidden>
        {scene(c)}<path d="M0 112h320" />
      </svg>
      <div className="absolute inset-x-0 bottom-0 flex justify-center"><ModularAvatarSVG dna={c.dna} age={c.age} currentYear={year} size={112} showFrame={false} /></div>
    </div>
  );
}
