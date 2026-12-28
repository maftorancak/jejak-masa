import { useState } from 'react';

const INK = '#3A2D28';
const KINDS = [
  ['duka', /wafat|duka|meninggal/i], ['kelahiran', /inf_0|lahir|tangis|bayi/i], ['sehat', /demam|sakit|sehat|rumah sakit|kesehatan/i],
  ['krisis', /krisis|inflasi|redenominasi|utang/i], ['cinta', /cinta|nikah|jodoh|ciuman|pasangan|restu/i],
  ['sekolah', /sekolah|belajar|ujian|guru|kampus|kata/i], ['bermain', /teman|main|halaman|sahabat/i],
  ['kerja', /kerja|karier|kantor|bisnis|usaha|gaji/i], ['perjalanan', /jalan|pindah|rantau|mudik|langkah/i],
  ['masadepan', /era |robot|digital|masa depan|teknologi/i], ['keluarga', /ibu|ayah|keluarga|orang tua|anak|warisan/i],
] as const;
export type SceneKind = (typeof KINDS)[number][0] | 'rumah';
export const sceneKind = (text: string): SceneKind => KINDS.find(([, re]) => re.test(text))?.[0] ?? 'rumah';

// [langit, tanah, aksen]
const COLORS: Record<SceneKind, [string, string, string]> = {
  duka: ['#B9B4C2', '#77807A', '#6E6478'], kelahiran: ['#FBE3C4', '#C98F6A', '#D96B4B'], sehat: ['#DCEDE8', '#9EC5BF', '#D96B4B'],
  krisis: ['#E7B48A', '#8A6552', '#A8452A'], cinta: ['#F8D3C5', '#6E9B97', '#D96B4B'], sekolah: ['#CFE5E0', '#C9A46A', '#6E9B97'],
  bermain: ['#BFE0DA', '#8FAE6B', '#E9B962'], kerja: ['#F3E2BE', '#A98663', '#6E9B97'], perjalanan: ['#F6CF94', '#7F9A6A', '#D96B4B'],
  masadepan: ['#3F5873', '#2F4A52', '#9EC5BF'], keluarga: ['#FAE0B0', '#B97F5A', '#6E9B97'], rumah: ['#D5E8E2', '#9CB07C', '#D96B4B'],
};

const person = (x: number, s: number, color: string) => (
  <g transform={`translate(${x} ${108 - 46 * s}) scale(${s})`}>
    <path d="M-13 46 Q-12 16 0 16 Q12 16 13 46Z" fill={color} />
    <circle cy="8" r="10" fill="#C98F6A" /><path d="M-11 8 Q-9 -6 0 -5 Q11 -5 11 8 Q2 0 -11 8Z" fill={INK} />
    <circle cx="-4" cy="10" r="1.4" fill={INK} /><circle cx="4" cy="10" r="1.4" fill={INK} />
  </g>
);

function Props({ kind, a }: { kind: SceneKind; a: string }) {
  switch (kind) {
    case 'kelahiran': return <>{person(120, 1.3, '#6E9B97')}<ellipse cx="160" cy="88" rx="26" ry="13" fill="#FAF3E6" /><circle cx="146" cy="84" r="9" fill="#E0A886" /><path d="M200 30a14 14 0 1 0 14 18 18 18 0 0 1-14-18z" fill="#E9B962" /></>;
    case 'sehat': return <><rect x="100" y="78" width="100" height="18" rx="6" fill="#FAF3E6" /><circle cx="116" cy="74" r="10" fill="#C98F6A" /><path d="M222 40h10v12h12v10h-12v12h-10V62h-12V52h12z" fill={a} />{person(70, 1.1, '#FAF3E6')}</>;
    case 'krisis': return <>{[60, 90, 120, 150].map((x, i) => <rect key={x} x={x} y={50 + i * 12} width="20" height={55 - i * 12} fill={a} />)}<path d="M55 30l50 22 25-8 55 34" stroke={INK} strokeWidth="4" fill="none" />{person(230, 1, '#6E9B97')}</>;
    case 'cinta': return <>{person(120, 1.3, '#6E9B97')}{person(165, 1.3, a)}<path d="M142 40c-22-16-8-32 0-20 8-12 22 4 0 20z" fill={a} /></>;
    case 'sekolah': return <><rect x="40" y="24" width="120" height="56" rx="4" fill="#4F716B" stroke="#8A6552" strokeWidth="5" /><path d="M56 44h60M56 58h80" stroke="#FAF3E6" strokeWidth="3" />{person(200, 1.3, a)}<path d="M225 92l22-6 22 6v10l-22-6-22 6z" fill="#FAF3E6" /></>;
    case 'bermain': return <>{person(100, 1, a)}{person(190, 0.9, '#D96B4B')}<circle cx="146" cy="96" r="12" fill="#D96B4B" /><path d="M250 20l18 16-18 20-18-20zM250 56q-10 18 6 30" fill={a} stroke={INK} /></>;
    case 'kerja': return <><rect x="70" y="80" width="130" height="8" fill={INK} /><path d="M80 88v20M190 88v20" stroke={INK} strokeWidth="5" /><rect x="118" y="52" width="46" height="28" rx="3" fill={a} />{person(220, 1.3, '#D96B4B')}<circle cx="86" cy="73" r="7" fill="#E9B962" /></>;
    case 'perjalanan': return <><path d="M130 108Q200 80 150 66T175 52" stroke="#FAF3E6" strokeWidth="14" fill="none" />{person(90, 1.2, a)}<rect x="104" y="80" width="18" height="16" rx="3" fill="#8A6552" /></>;
    case 'masadepan': return <>{[50, 85, 215, 250].map((x, i) => <rect key={x} x={x} y={30 + (i % 2) * 20} width="24" height="78" rx="12" fill={a} />)}{person(150, 1.2, '#E9B962')}<ellipse cx="150" cy="30" rx="30" ry="7" fill="#FAF3E6" /></>;
    case 'keluarga': return <>{person(110, 1.35, '#6E9B97')}{person(150, 0.85, '#E9B962')}{person(188, 1.25, '#D96B4B')}</>;
    case 'duka': return <><path d="M130 108V66a20 20 0 0 1 40 0v42z" fill="#D8D2C6" /><path d="M150 62v24M141 70h18" stroke={INK} strokeWidth="3" />{person(100, 1.1, a)}{[185, 196, 207].map((x) => <circle key={x} cx={x} cy="102" r="5" fill="#FAF3E6" />)}</>;
    default: return <><path d="M90 108V62l50-32 50 32v46z" fill="#FAF3E6" /><path d="M80 64l60-40 60 40z" fill={a} /><rect x="128" y="76" width="24" height="32" fill="#8A6552" /><rect x="102" y="72" width="18" height="16" fill="#E9B962" /><path d="M240 108V70" stroke="#8A6552" strokeWidth="6" /><circle cx="240" cy="58" r="24" fill="#6E9B97" /></>;
  }
}

// Foto asli per kategori; SVG di bawahnya tetap jadi fallback.
const PHOTOS: Record<SceneKind, string[]> = {"duka": ["family_standing_near_empty_chair"], "kelahiran": ["parents_holding_newborn_baby"], "sehat": ["doctor_speaking_with_adult_patient", "elderly_adult_relaxing_in_clinic", "mother_watching_resting_child"], "krisis": ["office_worker_hesitating_over_en", "startled_adult_discovering_files", "worker_carrying_box_of_belongings"], "cinta": ["adults_embracing_on_veranda", "couple_bowing_to_seated_parents"], "sekolah": ["schoolchildren_taking_exam_at_desks", "students_smiling_on_road"], "bermain": ["children_meeting_at_bamboo_fence", "toddler_standing_in_family_home"], "kerja": ["adult_working_late_with_robot", "adults_in_harbor_warehouse_at", "artisan_presenting_masterwork_on", "office_worker_hesitating_over_en", "two_adults_meeting_at_market"], "perjalanan": ["adult_with_suitcase_on_train", "family_walking_village_path_rice", "students_smiling_on_road"], "masadepan": ["adult_working_late_with_robot", "person_holding_glowing_memory_orb"], "keluarga": ["adult_and_relative_at_window", "adults_talking_at_kitchen_table", "elder_handing_keys_to_adult", "family_admiring_ceremonial_keris", "family_sharing_dinner_at_table"], "rumah": ["adult_sipping_tea_on_porch", "older_person_tending_potted_plants", "performer_looking_at_curtained_door", "teenager_standing_in_doorway", "toddler_standing_in_family_home", "young_adult_looking_in_mirror"]};

export function EventIllustration({ text }: { text: string }) {
  const kind = sceneKind(text);
  const [failed, setFailed] = useState(false);
  const [sky, ground, accent] = COLORS[kind];
  const v = [...text].reduce((n, ch) => n + ch.charCodeAt(0), 0) % 100;
  const hash = [...text].reduce((n, ch) => (n * 31 + ch.charCodeAt(0)) >>> 0, 7);
  const photo = PHOTOS[kind][hash % PHOTOS[kind].length];
  return (
    <div className="relative shrink-0 overflow-hidden rounded-xl" style={{ height: 'clamp(86px, 20dvh, 170px)', background: sky }}>
      <svg viewBox="0 0 300 120" preserveAspectRatio="xMidYMid slice" className="h-full w-full" role="img" aria-label={`Ilustrasi ${kind}`}>
        <circle cx={30 + v * 2.4} cy={24 + (v % 3) * 6} r="16" fill="#F6D58E" opacity="0.9" />
        <path d={`M0 90Q${60 + v} ${40 + (v % 30)} 190 82T300 70V120H0Z`} fill={ground} opacity="0.55" />
        <path d={`M0 104Q150 ${88 + (v % 12)} 300 104V120H0Z`} fill={ground} />
        <Props kind={kind} a={accent} />
      </svg>
      {photo && !failed && (
        <img src={`./illustrations/${photo}.jpg`} alt="" onError={() => setFailed(true)}
          className="absolute inset-0 h-full w-full object-cover object-[50%_25%]" />
      )}
    </div>
  );
}
