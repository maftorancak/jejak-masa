export type DecadeThemeId =
  | 'sepia_50_60'
  | 'olive_70'
  | 'mustard_80'
  | 'pop_90'
  | 'editorial_00_20'
  | 'retro_future_30plus';

export type ThemeMode = 'auto' | 'light' | 'dark';

export interface DecadeThemeMeta {
  id: DecadeThemeId;
  label: string;
  rangeLabel: string;
  subtitle: string;
  swatchPrimary: string;
  swatchSecondary: string;
}

export const DECADE_THEMES: Record<DecadeThemeId, DecadeThemeMeta> = {
  sepia_50_60: {
    id: 'sepia_50_60',
    label: 'Sepia Klasik',
    rangeLabel: '1950–1969',
    subtitle: 'Cetak koran awal kemerdekaan',
    swatchPrimary: '#8C3B2B',
    swatchSecondary: '#6A5B3E',
  },
  olive_70: {
    id: 'olive_70',
    label: 'Zaitun Hangat',
    rangeLabel: '1970–1979',
    subtitle: 'Kertas krem & tinta zaitun',
    swatchPrimary: '#4D5D3B',
    swatchSecondary: '#A85B2A',
  },
  mustard_80: {
    id: 'mustard_80',
    label: 'Mustard & Teal',
    rangeLabel: '1980–1989',
    subtitle: 'Poster cetak bata & teal',
    swatchPrimary: '#B8442C',
    swatchSecondary: '#156064',
  },
  pop_90: {
    id: 'pop_90',
    label: 'Pop-Retro',
    rangeLabel: '1990–1999',
    subtitle: 'Zine warna kontras era reformasi',
    swatchPrimary: '#A3276A',
    swatchSecondary: '#1D5B9B',
  },
  editorial_00_20: {
    id: 'editorial_00_20',
    label: 'Editorial Modern',
    rangeLabel: '2000–2029',
    subtitle: 'Bersih, tajam & responsif',
    swatchPrimary: '#C83E37',
    swatchSecondary: '#156064',
  },
  retro_future_30plus: {
    id: 'retro_future_30plus',
    label: 'Retro-Futurism',
    rangeLabel: '2030+',
    subtitle: 'Arsip siber & kertas perak',
    swatchPrimary: '#0E7478',
    swatchSecondary: '#C84B28',
  },
};

export function getDecadeThemeForYear(year: number): DecadeThemeMeta {
  if (year < 1970) return DECADE_THEMES.sepia_50_60;
  if (year < 1980) return DECADE_THEMES.olive_70;
  if (year < 1990) return DECADE_THEMES.mustard_80;
  if (year < 2000) return DECADE_THEMES.pop_90;
  if (year < 2030) return DECADE_THEMES.editorial_00_20;
  return DECADE_THEMES.retro_future_30plus;
}

export function resolveIsDark(mode: ThemeMode): boolean {
  if (mode === 'dark') return true;
  if (mode === 'light') return false;
  if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
    return window.matchMedia('(prefers-color-scheme: dark)').matches;
  }
  return false;
}
