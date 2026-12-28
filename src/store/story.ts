import type { BranchedEventDef } from '../data/index.ts';
import type { Character, GameState } from '../types/index.ts';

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

export interface StoryCard { title: string; text: string; tone: 'open' | 'good' | 'bad' | 'big' }

/** Kartu cerita satu tahun untuk tokoh: pembuka, lalu kejadian dari catatan tahun itu. */
export function buildYearCards(game: GameState, c: Character): StoryCard[] {
  const y = game.currentYear;
  const place = c.country === 'ID' ? `di tanah ${(c.region ?? 'jawa').replace(/_/g, ' ')}` : 'di negeri tempatmu tumbuh';
  const air = y < 1980 ? 'Radio di beranda berkeresek' : y < 2000 ? 'Televisi tetangga menyala' : y < 2027 ? 'Layar ponsel berpendar' : 'Asisten rumah berbisik';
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
    text: `${self} ${air} ${place}. Kabar tahun ini: ${game.currentHeadline}`,
    tone: c.age === 0 || [6, 13, 18, 40, 60].includes(c.age) ? 'big' : 'open',
  }];
  for (const e of game.lifeLog.filter((l) => l.year === y && (!l.characterId || l.characterId === c.id || l.severity === 'milestone')).slice(0, 4).reverse()) {
    if (e.title.startsWith('Dinasti') || c.milestones.some((m) => m.includes(e.title))) continue;
    cards.push({
      title: e.title,
      text: e.detail,
      tone: ['crisis', 'secret', 'warn'].includes(e.severity) ? 'bad' : e.severity === 'milestone' ? 'big' : 'good',
    });
  }
  return cards;
}
