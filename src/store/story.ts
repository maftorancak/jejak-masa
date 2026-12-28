import type { BranchedEventDef } from '../data/index.ts';
import type { Character, GameState } from '../types/index.ts';
import { REGIONS } from '../data/regions.ts';

type Fx = BranchedEventDef['options'][number]['effects'];
const opt = (id: string, label: string, outcomeText: string, effects: Fx) => ({ id, label, outcomeText, effects });
const ev = (age: number, title: string, prompt: string, a: ReturnType<typeof opt>, b: ReturnType<typeof opt>): BranchedEventDef =>
  ({ id: `inf_${age}`, title, prompt, minAge: age, maxAge: age, oneTime: true, options: [a, b] });

export const INFANT_EVENTS: BranchedEventDef[] = [
  ev(0, 'Tangis Pertama', 'Dunia terang dan dingin. Lalu ada hangat dada ibumu, bau minyak telon, dan suara berat yang bergetar membisikkan nama panggilanmu.',
    opt('genggam', 'Genggam jari yang mendekat', 'Jari mungilmu menutup. Ayahmu menahan napas, lalu tertawa dengan mata basah.', { stats: { happiness: 6 }, parentingHint: 'warm' }),
    opt('nangis', 'Menangis sekeras-kerasnya', 'Seisi rumah terbangun. "Paru-parunya kuat," kata nenek sambil mengayunmu.', { stats: { health: 5 } })),
  ev(1, 'Langkah Pertama', 'Lantai terasa sejuk di telapak kakimu. Di seberang tikar, kedua tangan ibu terbuka menunggumu.',
    opt('jalan', 'Lepaskan pegangan dan melangkah', 'Satu, dua... kamu jatuh ke pelukannya. Sorak kecil memenuhi ruang tengah.', { stats: { health: 3, happiness: 6 }, traitDrift: { brave: 5 } }),
    opt('rangkak', 'Merangkak saja, lebih aman', 'Kamu tiba dengan selamat. Ibu tersenyum: tak apa, ada waktunya.', { stats: { smarts: 3 }, traitDrift: { cautious: 5 } })),
  ev(2, 'Demam Tengah Malam', 'Badanmu panas. Kipas anyaman bergerak pelan, dan dari balik pintu terdengar orang tuamu menghitung uang untuk berobat.',
    opt('tidur', 'Pejamkan mata dalam dekapan', 'Subuh datang bersama keringat dingin. Demammu turun; ibu belum tidur sedetik pun.', { stats: { health: 4 }, parentingHint: 'warm' }),
    opt('rewel', 'Rewel minta digendong keliling', 'Ayah berjalan mondar-mandir sampai lengannya kebas, bersenandung sumbang di telingamu.', { stats: { happiness: 4, health: -2 } })),
  ev(3, 'Kata-kata Baru', 'Sore itu hujan memukul atap. Kamu punya seribu "kenapa", sementara orang dewasa sedang lelah.',
    opt('tanya', 'Terus bertanya', 'Kamu mendapat cerita panjang tentang dari mana hujan datang, separuhnya dikarang.', { stats: { smarts: 6 }, traitDrift: { analytical: 4 } }),
    opt('main', 'Main sendiri di sudut rumah', 'Kardus bekas berubah jadi kapal. Kamu kaptennya.', { stats: { happiness: 5 }, traitDrift: { introvert: 4 } })),
  ev(4, 'Teman di Halaman', 'Seorang anak tetangga berdiri di pagar, memeluk mainan, melirikmu malu-malu.',
    opt('ajak', 'Ajak dia bermain', 'Tanah di bawah kuku, tawa sampai dipanggil pulang. Kamu punya teman pertama.', { stats: { happiness: 7 }, traitDrift: { extrovert: 5 } }),
    opt('simpan', 'Peluk mainanmu sendiri', 'Dia pergi pelan-pelan. Mainanmu aman, tapi sore terasa panjang.', { stats: { happiness: -2 }, traitDrift: { cautious: 3 } })),
  ev(5, 'Piring yang Pecah', 'PRANG. Piring kesayangan ibu berserakan di lantai dapur. Belum ada yang melihat.',
    opt('jujur', 'Panggil ibu dan mengaku', 'Ibu memeriksa kakimu dulu, baru piringnya. "Terima kasih sudah jujur."', { stats: { reputation: 4, happiness: 3 }, traitDrift: { loyal: 4 } }),
    opt('sembunyi', 'Sembunyi di kolong meja', 'Jantungmu berdegup kencang sampai langkah ibu berhenti tepat di depanmu.', { stats: { stress: 5 }, traitDrift: { cautious: 4 } })),
];

/** Ganti panggilan keluarga di narasi sesuai latar wilayah. */
export function localizeText(text: string, c: Character): string {
  if (!c.originRegion) return text;
  const { terms } = REGIONS[c.originRegion];
  return text.replace(/\b(ibu|ayah|nenek|kakek)(?!\s+kota)(mu|nya)?\b/gi, (_m, word: string, suffix = '') => {
    const term = terms[word.toLowerCase() as keyof typeof terms];
    return (word[0] === word[0].toUpperCase() ? term : term.toLowerCase()) + suffix;
  });
}

export function localizeEvent(ev: BranchedEventDef, c: Character): BranchedEventDef {
  const t = (s: string) => localizeText(s, c);
  return {
    ...ev,
    title: t(ev.title),
    prompt: t(ev.prompt),
    options: ev.options.map((o) => ({ ...o, label: t(o.label), outcomeText: t(o.outcomeText) })),
  };
}

/** Momen khas wilayah untuk tahun ini: masa kecil, sekolah, remaja, atau tradisi keluarga. */
function regionalCard(year: number, c: Character): StoryCard | undefined {
  if (!c.originRegion || c.age === 0) return undefined;
  const r = REGIONS[c.originRegion];
  const young = c.age < 18;
  // Dewasa: cukup tiap 3 tahun agar tidak berulang-ulang.
  if (!young && c.age % 3 !== 0) return undefined;
  const stage = c.age < 6 ? ['Di Rumah', r.home] as const : c.age < 13 ? ['Masa Sekolah', r.school] as const : ['Masa Remaja', r.teen] as const;
  const [title, pool] = young && c.age % 2 === 0 ? stage : ['Tradisi Keluarga', r.tradition] as const;
  const index = young ? Math.floor(c.age / 2) : Math.floor(year / 3);
  return { title, text: pool[index % pool.length].replace('{kota}', c.originCity ?? r.cities[0]), tone: 'open' };
}

const ERA_MOODS: Array<[number, string]> = [
  [1960, 'Republik masih muda; kabar datang lewat radio dan obrolan tetangga.'],
  [1970, 'Harga beras jadi bahan cemas, lagu dari radio jadi penghibur.'],
  [1980, 'Jalan diaspal, pabrik berdiri, dan banyak orang mulai merantau.'],
  [1990, 'Kaset diputar berulang, dan satu televisi ditonton satu gang.'],
  [2000, 'Telepon genggam baru muncul di tengah hari-hari yang bergejolak.'],
  [2010, 'Warnet ramai, pulsa dihemat, dan dunia terasa makin dekat.'],
  [2020, 'Ponsel pintar ada di mana-mana, ojek datang lewat aplikasi.'],
  [2030, 'Semua serba daring, tetapi meja makan masih tempat bercerita.'],
  [Infinity, 'Zaman berubah cepat; yang lama dicari lagi dengan cara baru.'],
];
export const eraMood = (year: number): string => ERA_MOODS.find(([end]) => year < end)![1];

export interface StoryCard { title: string; text: string; tone: 'open' | 'good' | 'bad' | 'big'; news?: string }

/** Kartu cerita satu tahun untuk tokoh: pembuka, lalu kejadian dari catatan tahun itu. */
export function buildYearCards(game: GameState, c: Character): StoryCard[] {
  const y = game.currentYear;
  const moments: StoryCard[] = (game.moments ?? []).filter((m) => m.characterId === c.id);
  const self =
    c.age === 0 ? 'Kamu baru saja lahir. Semua masih berupa hangat, bau, dan suara.'
    : c.age < 6 ? 'Meja makan setinggi langit, dan suara orang tuamu adalah seluruh duniamu.'
    : c.age < 13 ? 'Lututmu penuh bekas jatuh, tasmu terasa terlalu besar.'
    : c.age < 18 ? 'Cermin membuatmu canggung. Kamu ingin dianggap dewasa.'
    : c.age < 40 ? 'Pagi datang cepat, dan pilihanmu kini punya harga.'
    : c.age < 60 ? 'Punggungmu mulai bicara, tapi banyak orang bersandar padamu.'
    : 'Langkahmu pelan. Kenangan datang tanpa diundang.';
  const cards: StoryCard[] = [{
    title: `Tahun ${y} · usiamu ${c.age}`,
    text: `${c.age === 0 && c.originRegion ? REGIONS[c.originRegion].birth.replace('{kota}', c.originCity ?? '') : self} ${causeEffect(c, y)}`,
    news: game.currentHeadline,
    tone: c.age === 0 || [6, 13, 18, 40, 60].includes(c.age) ? 'big' : 'open',
  }];
  const regional = regionalCard(y, c);
  if (regional) cards.push(regional);
  for (const e of game.lifeLog.filter((l) => l.year === y && (!l.characterId || l.characterId === c.id || l.severity === 'milestone')).slice(0, 4).reverse()) {
    if (e.title.startsWith('Dinasti') || c.milestones.some((m) => m.includes(e.title))) continue;
    cards.push({
      title: e.title,
      text: e.detail,
      tone: ['crisis', 'secret', 'warn'].includes(e.severity) ? 'bad' : e.severity === 'milestone' ? 'big' : 'good',
    });
  }
  return [...moments, ...cards];
}

/** Sebab → akibat dari keadaan tokoh; digilir per tahun agar tidak berulang. */
function causeEffect(c: Character, year: number): string {
  const s = c.stats;
  const facts = [
    c.personalDebtPPU > 0 && 'Karena utang belum lunas, setiap belanja kini kamu hitung dua kali.',
    s.stress > 60 && 'Karena beban menumpuk, tidurmu pendek dan kesabaranmu menipis.',
    s.health < 40 && 'Karena tubuh lama diabaikan, tenagamu cepat habis.',
    s.health >= 75 && 'Karena badanmu terjaga, hari panjang terasa ringan.',
    s.happiness < 40 && 'Karena hati sedang berat, ajakan orang sering kamu tolak.',
    s.happiness >= 70 && 'Karena hatimu lapang, orang senang singgah di dekatmu.',
    s.smarts >= 65 && 'Karena rajin belajar, orang mulai meminta pendapatmu.',
    s.reputation >= 60 && 'Karena namamu baik, satu pintu terbuka tanpa kamu ketuk.',
    Boolean(c.career && !c.career.isRetired) && `Karena bekerja sebagai ${c.career?.title}, hari-harimu diatur jadwal dan gaji.`,
    c.childrenIds.length > 0 && 'Karena ada anak yang menunggu, rencanamu tak lagi hanya tentang dirimu.',
  ].filter((f): f is string => Boolean(f));
  return facts.length ? facts[year % facts.length] : '';
}
