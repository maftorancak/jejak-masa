import type { BranchedEventDef } from '../data/index.ts';
import type { Character } from '../types/index.ts';

export const KTP_MIN_AGE = 17;
export const KTP_LOCK_TEXT = 'Investasi terbuka di usia 17+ setelah membuat KTP';

/** KTP hanya syarat bagi karakter Indonesia; di negeri lain cukup batas usia. */
export const canInvest = (c: Character): boolean => c.age >= KTP_MIN_AGE && (c.country !== 'ID' || c.hasKtp);

export const needsKtp = (c: Character): boolean =>
  c.isAlive && c.country === 'ID' && c.age >= KTP_MIN_AGE && !c.hasKtp;

export const KTP_EVENT: BranchedEventDef = {
  id: 'ktp_17',
  title: 'KTP Pertama',
  minAge: KTP_MIN_AGE,
  maxAge: KTP_MIN_AGE,
  oneTime: true,
  prompt:
    'Umurmu tujuh belas. Dengan map berisi fotokopi Kartu Keluarga dan surat pengantar RT, kamu antre di kelurahan untuk urusan KTP. Di ujung antrean menunggu kursi plastik, latar polos, dan foto formal pertamamu.',
  options: [
    {
      id: 'ditemani',
      label: 'Antre ditemani ibu',
      outcomeText: 'Ibu merapikan kerahmu sebelum lampu kamera menyala. Berminggu-minggu kemudian KTP pertamamu jadi. Fotonya kaku, tetapi ibu memandanginya lama.',
      effects: { grantKtp: true, stats: { happiness: 4 } },
    },
    {
      id: 'sendiri',
      label: 'Urus sendiri sampai Disdukcapil',
      outcomeText: 'Bolak-balik loket, salah map, antre lagi. Saat KTP pertama akhirnya di tanganmu, rasanya seperti resmi jadi orang dewasa.',
      effects: { grantKtp: true, stats: { smarts: 3, stress: 3 } },
    },
  ],
};
