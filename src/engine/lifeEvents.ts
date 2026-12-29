import type { Character } from '../types/index.ts';

export interface YearEvent { title: string; text: string; tone: 'good' | 'bad' | 'big' }
type Delta = Partial<Record<'happiness' | 'health' | 'smarts' | 'stress' | 'reputation', number>>;
type Fact = [text: string, effect: string, delta: Delta, global?: boolean];

const HISTORY: Record<number, Fact> = {
  1945: ['Proklamasi kemerdekaan Indonesia dibacakan.', 'Rumahmu dipenuhi harap sekaligus cemas.', { happiness: 4, stress: 4 }],
  1949: ['Kedaulatan Indonesia diakui.', 'Orang di sekitarmu mulai berani menyusun rencana.', { happiness: 3 }],
  1955: ['Pemilu pertama digelar dan Bandung menjadi tuan rumah Konferensi Asia-Afrika.', 'Obrolan warung mendadak soal dunia.', { smarts: 2 }],
  1962: ['Jakarta menjadi tuan rumah Asian Games.', 'Kampung ramai berkumpul di dekat radio.', { happiness: 4 }],
  1965: ['Peristiwa G30S mengguncang negeri, disusul kekerasan luas.', 'Keluargamu memilih banyak diam.', { stress: 10, happiness: -5 }],
  1969: ['Manusia mendarat di Bulan.', 'Kamu menatap langit lebih lama dari biasanya.', { smarts: 2 }, true],
  1973: ['Krisis minyak dunia terjadi.', 'Harga-harga membuat dapur berhitung.', { stress: 4 }, true],
  1976: ['Satelit Palapa diluncurkan.', 'Kabar dari jauh terasa makin dekat.', { smarts: 2 }],
  1983: ['Gerhana matahari total melintasi Jawa.', 'Siang yang gelap itu tak akan kamu lupakan.', { smarts: 2 }],
  1997: ['Krisis moneter menghantam.', 'Belanja rumah dipangkas.', { stress: 8, happiness: -4 }],
  1998: ['Reformasi: Presiden Soeharto mundur.', 'Semua orang punya pendapat, dan was-was.', { stress: 5, smarts: 2 }],
  2002: ['Bom Bali menewaskan banyak orang.', 'Berita itu membuat rumah hening.', { stress: 5, happiness: -3 }],
  2004: ['Tsunami melanda Aceh.', 'Kamu ikut mengumpulkan bantuan.', { happiness: -4, reputation: 3 }],
  2006: ['Gempa besar mengguncang Yogyakarta.', 'Kamu memeriksa kabar kerabat berulang kali.', { stress: 5 }],
  2009: ['Batik diakui UNESCO.', 'Kain lama di lemari kamu pakai dengan bangga.', { happiness: 3 }],
  2010: ['Gunung Merapi meletus besar.', 'Abu dan kabar pengungsian memenuhi hari.', { stress: 5, health: -2 }],
  2018: ['Asian Games digelar di Jakarta dan Palembang.', 'Sorak pertandingan menular ke rumahmu.', { happiness: 4 }],
  2020: ['Pandemi COVID-19 melanda.', 'Hari-hari dihabiskan di rumah.', { stress: 8, health: -4 }, true],
};

const PERSONAL: [string, string, Delta, number][] = [
  ['Sakit beberapa minggu', 'Karena kelelahan, demam memaksamu beristirahat.', { health: -6 }, 0],
  ['Sahabat datang', 'Kunjungan tak terduga membuat hatimu ringan.', { happiness: 6 }, 5],
  ['Kehilangan barang berharga', 'Kamu lengah sebentar, lalu menyesalinya lama.', { happiness: -5, stress: 4 }, 12],
  ['Dipuji tetangga', 'Bantuan kecilmu ternyata diingat orang.', { reputation: 5 }, 8],
  ['Menemukan buku bagus', 'Satu buku membuka cara pandang baru.', { smarts: 4 }, 7],
  ['Banjir di lingkungan', 'Air naik semalaman dan semua orang saling bantu.', { stress: 6, health: -3 }, 0],
  ['Liburan singkat', 'Perjalanan pendek mengembalikan tenagamu.', { stress: -8, happiness: 4 }, 10],
];

const NAMES = ['Sari', 'Budi', 'Wayan', 'Asep', 'Maria', 'Yohanes', 'Dewi', 'Rizal', 'Ketut', 'Euis', 'Agus', 'Ningsih'];

/** Kejadian sejarah, kejadian pribadi, dan kenalan baru pada satu tahun. */
export function yearExtras(input: Character, year: number): { character: Character; events: YearEvent[] } {
  let c = input;
  const events: YearEvent[] = [];
  if (!c.isAlive) return { character: c, events };
  const seed = year * 7 + c.age + [...c.id].reduce((n, ch) => n + ch.charCodeAt(0), 0);
  const apply = (d: Delta) => {
    const stats = { ...c.stats };
    for (const k of Object.keys(d) as (keyof Delta)[]) stats[k] = Math.max(0, Math.min(100, stats[k] + d[k]!));
    c = { ...c, stats };
  };
  const fact = HISTORY[year];
  if (fact && c.age >= 5 && (fact[3] || c.country === 'ID')) {
    apply(fact[2]);
    events.push({ title: `Sejarah ${year}`, text: `${fact[0]} ${fact[1]}`, tone: 'big' });
  }
  const [title, text, delta, minAge] = PERSONAL[seed % PERSONAL.length]!;
  if (seed % 2 === 0 && c.age >= minAge) {
    apply(delta);
    events.push({ title, text, tone: (delta.happiness ?? 0) + (delta.health ?? 0) < 0 ? 'bad' : 'good' });
  }
  const circle = c.circle ?? [];
  const has = (kind: string) => circle.some((f) => f.kind === kind);
  const kind = c.age >= 6 && c.age < 18 && (!has('Teman sekolah') || c.age === 12 || c.age === 15) ? 'Teman sekolah'
    : c.age >= 18 && c.career && !c.career.isRetired && !has('Rekan kerja') ? 'Rekan kerja'
    : c.age >= 23 && !has('Tetangga') ? 'Tetangga' : null;
  if (kind) {
    const name = NAMES.filter((n) => !circle.some((f) => f.name === n))[seed % (NAMES.length - circle.length)] ?? NAMES[seed % NAMES.length]!;
    c = { ...c, circle: [...circle, { name, kind, since: year }].slice(-8) };
    events.push({ title: `${kind} baru: ${name}`, text: `Kamu mulai akrab dengan ${name}. Obrolan kecil berubah jadi kebiasaan.`, tone: 'good' });
  }
  return { character: c, events };
}
