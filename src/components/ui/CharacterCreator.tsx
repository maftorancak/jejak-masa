import { useMemo, useState } from 'react';
import type {
  CountryCode,
  Difficulty,
  Gender,
  HistoryMode,
  IndonesianRegion,
  SexualOrientation,
} from '../../types/index.ts';
import { generateUniqueAvatarDNA } from '../../engine/index.ts';
import { useGameStore, type SaveSlotIndex } from '../../store/gameStore.ts';
import { ModularAvatarSVG } from '../avatar/index.ts';
import { StampOverlay } from '../illustrations/index.ts';
import { getDecadeThemeForYear } from '../../utils/decadeTheme.ts';

export interface CharacterCreatorProps {
  onStarted: () => void;
}

const REGION_OPTIONS: Array<{ id: string; label: string; country: CountryCode; region?: IndonesianRegion }> = [
  { id: 'ID_jawa', label: 'Indonesia — Jawa', country: 'ID', region: 'jawa' },
  { id: 'ID_bali', label: 'Indonesia — Bali', country: 'ID', region: 'bali' },
  { id: 'US', label: 'Amerika Serikat', country: 'US' },
  { id: 'DE', label: 'Jerman', country: 'DE' },
  { id: 'USSR', label: 'Uni Soviet / Rusia', country: 'USSR' },
  { id: 'BR', label: 'Brasil', country: 'BR' },
];

export function CharacterCreator({ onStarted }: CharacterCreatorProps) {
  const { startNewGame, slots, loadFromSlot, activeSlot, setActiveSlot, audioMuted, toggleMute } = useGameStore();
  const [firstName, setFirstName] = useState('Raka');
  const [lastName, setLastName] = useState('Pratama');
  const [gender, setGender] = useState<Gender>('male');
  const [orientation, setOrientation] = useState<SexualOrientation>('heterosexual');
  const [birthYear, setBirthYear] = useState(1975);
  const [regionKey, setRegionKey] = useState('ID_jawa');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [historyMode, setHistoryMode] = useState<HistoryMode>('historical_realistic');
  const [seedOffset, setSeedOffset] = useState(42);

  const selectedLoc = REGION_OPTIONS.find((r) => r.id === regionKey) ?? REGION_OPTIONS[0];
  const decade = getDecadeThemeForYear(birthYear);

  const previewDna = useMemo(() => {
    return generateUniqueAvatarDNA({
      baseSeed: birthYear * 97 + seedOffset * 131 + (gender === 'female' ? 17 : gender === 'nonbinary' ? 31 : 7),
      birthYear,
      country: selectedLoc.country,
      gender,
      generation: 1,
      usedDnaHashes: new Set<string>(),
    });
  }, [birthYear, seedOffset, selectedLoc.country, gender]);

  const handleStart = () => {
    startNewGame(
      {
        firstName: firstName.trim() || 'Raka',
        lastName: lastName.trim() || 'Pratama',
        gender,
        orientation,
        country: selectedLoc.country,
        region: selectedLoc.region,
        difficulty,
        historyMode,
        startYear: birthYear,
        startingAge: 18,
        worldSeed: birthYear * 1000 + seedOffset * 37,
      },
      activeSlot,
    );
    onStarted();
  };

  return (
    <div
      data-era-theme={decade.id}
      className="min-h-screen halftone-bg flex justify-center"
    >
      <main className="w-full max-w-[430px] min-h-screen px-4 py-5 flex flex-col gap-4">
        {/* Header Poster Risograph */}
        <header className="riso-card rounded-2xl p-4 relative overflow-hidden halftone-card">
          <div className="flex items-start justify-between gap-2">
            <div>
              <p className="text-[10px] font-black uppercase tracking-[0.2em] text-[var(--riso-accent)]">
                Life Simulator • 1950–∞
              </p>
              <h1 className="font-editorial text-3xl font-black leading-none mt-1 text-[var(--ink)]">
                Jejak Masa
              </h1>
              <p className="text-xs font-bold text-[var(--ink-muted)] mt-1">
                Cetak riwayat dinasti lintas generasi.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleMute}
              className="w-10 h-10 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper-card)] flex items-center justify-center riso-shadow-sm shrink-0"
              aria-label={audioMuted ? 'Aktifkan suara' : 'Bisukan suara'}
            >
              {audioMuted ? '🔇' : '🔊'}
            </button>
          </div>
          <div className="mt-3 flex items-center gap-3">
            <ModularAvatarSVG
              dna={previewDna}
              age={18}
              currentYear={birthYear + 18}
              size={84}
              showFrame
            />
            <div className="flex-1 min-w-0 space-y-1.5">
              <StampOverlay label={decade.label.toUpperCase()} tone="teal" rotateDeg={-4} />
              <p className="text-xs font-bold text-[var(--ink)] leading-snug">
                {firstName || 'Raka'} {lastName || 'Pratama'} · {birthYear}
              </p>
              <button
                type="button"
                onClick={() => setSeedOffset((n) => n + 1)}
                className="min-h-[38px] px-3 rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] text-[11px] font-black text-[var(--ink)] riso-shadow-sm active:translate-x-[1px] active:translate-y-[1px]"
              >
                ↻ Acak Wajah & DNA
              </button>
            </div>
          </div>
        </header>

        {/* Lanjutkan Save yang ada */}
        {slots.some((s) => !s.isEmpty) && (
          <section className="riso-card-sm rounded-xl p-3 space-y-2">
            <p className="text-[10.5px] font-black uppercase tracking-wider text-[var(--ink-muted)]">
              Lanjutkan Dinasti Tersimpan
            </p>
            <div className="grid grid-cols-3 gap-1.5">
              {slots.map((s) => (
                <button
                  key={s.slot}
                  type="button"
                  disabled={s.isEmpty}
                  onClick={() => {
                    if (loadFromSlot(s.slot as SaveSlotIndex)) onStarted();
                  }}
                  className="min-h-[48px] rounded-lg border-2 border-[var(--ink)] bg-[var(--paper-tint)] p-1.5 text-left disabled:opacity-35"
                >
                  <div className="text-[9.5px] font-black text-[var(--riso-secondary)]">Slot {s.slot}</div>
                  <div className="text-[10px] font-black text-[var(--ink)] truncate">
                    {s.isEmpty ? 'Kosong' : s.familyName}
                  </div>
                  {!s.isEmpty && (
                    <div className="text-[9px] font-bold text-[var(--ink-muted)]">{s.currentYear}</div>
                  )}
                </button>
              ))}
            </div>
          </section>
        )}

        {/* Form Pembuatan Karakter */}
        <section className="riso-card rounded-2xl p-4 space-y-3.5">
          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Nama Depan</span>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                maxLength={20}
                className="mt-1 w-full h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-3 text-sm font-bold text-[var(--ink)]"
              />
            </label>
            <label className="block">
              <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Nama Keluarga</span>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                maxLength={20}
                className="mt-1 w-full h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-3 text-sm font-bold text-[var(--ink)]"
              />
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2.5">
            <label className="block">
              <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Gender</span>
              <select
                value={gender}
                onChange={(e) => setGender(e.target.value as Gender)}
                className="mt-1 w-full h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2.5 text-sm font-bold text-[var(--ink)]"
              >
                <option value="male">Laki-laki</option>
                <option value="female">Perempuan</option>
                <option value="nonbinary">Non-biner</option>
              </select>
            </label>
            <label className="block">
              <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Orientasi</span>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as SexualOrientation)}
                className="mt-1 w-full h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2.5 text-sm font-bold text-[var(--ink)]"
              >
                <option value="heterosexual">Heteroseksual</option>
                <option value="homosexual">Homoseksual</option>
                <option value="bisexual">Biseksual</option>
                <option value="asexual">Aseksual</option>
              </select>
            </label>
          </div>

          <label className="block">
            <div className="flex justify-between items-center">
              <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Tahun Mulai / Lahir</span>
              <span className="text-sm font-black text-[var(--riso-accent)]">{birthYear}</span>
            </div>
            <input
              type="range"
              min={1950}
              max={2010}
              step={1}
              value={birthYear}
              onChange={(e) => setBirthYear(Number(e.target.value))}
              className="mt-1 w-full accent-[var(--riso-accent)] h-6"
            />
            <div className="flex justify-between text-[9.5px] font-bold text-[var(--ink-muted)]">
              <span>1950</span>
              <span>1980</span>
              <span>2010</span>
            </div>
          </label>

          <label className="block">
            <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Wilayah Asal</span>
            <select
              value={regionKey}
              onChange={(e) => setRegionKey(e.target.value)}
              className="mt-1 w-full h-11 rounded-xl border-2 border-[var(--ink)] bg-[var(--paper)] px-2.5 text-sm font-bold text-[var(--ink)]"
            >
              {REGION_OPTIONS.map((r) => (
                <option key={r.id} value={r.id}>{r.label}</option>
              ))}
            </select>
          </label>

          <div>
            <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Tingkat Kesulitan</span>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {([
                { id: 'easy', label: 'Santai' },
                { id: 'normal', label: 'Normal' },
                { id: 'harsh', label: 'Keras' },
              ] as const).map((d) => (
                <button
                  key={d.id}
                  type="button"
                  onClick={() => setDifficulty(d.id)}
                  className={`min-h-[44px] rounded-xl border-2 border-[var(--ink)] text-xs font-black ${
                    difficulty === d.id
                      ? 'bg-[var(--riso-secondary)] text-[var(--riso-secondary-text)] riso-shadow-sm'
                      : 'bg-[var(--paper)] text-[var(--ink)]'
                  }`}
                >
                  {d.label}
                </button>
              ))}
            </div>
          </div>

          <div>
            <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Mode Sejarah</span>
            <div className="mt-1 grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={() => setHistoryMode('historical_realistic')}
                className={`min-h-[48px] rounded-xl border-2 border-[var(--ink)] px-2 text-xs font-black leading-tight ${
                  historyMode === 'historical_realistic'
                    ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)] riso-shadow-sm'
                    : 'bg-[var(--paper)] text-[var(--ink)]'
                }`}
              >
                Realistis Sejarah
              </button>
              <button
                type="button"
                onClick={() => setHistoryMode('free')}
                className={`min-h-[48px] rounded-xl border-2 border-[var(--ink)] px-2 text-xs font-black leading-tight ${
                  historyMode === 'free'
                    ? 'bg-[var(--riso-accent)] text-[var(--riso-accent-text)] riso-shadow-sm'
                    : 'bg-[var(--paper)] text-[var(--ink)]'
                }`}
              >
                Mode Bebas
              </button>
            </div>
          </div>

          <div>
            <span className="text-[10.5px] font-black uppercase text-[var(--ink-muted)]">Simpan di Slot</span>
            <div className="mt-1 grid grid-cols-3 gap-1.5">
              {([1, 2, 3] as SaveSlotIndex[]).map((sl) => (
                <button
                  key={sl}
                  type="button"
                  onClick={() => setActiveSlot(sl)}
                  className={`min-h-[40px] rounded-lg border-2 border-[var(--ink)] text-xs font-black ${
                    activeSlot === sl
                      ? 'bg-[var(--ink)] text-[var(--paper)]'
                      : 'bg-[var(--paper)] text-[var(--ink)]'
                  }`}
                >
                  Slot {sl}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            onClick={handleStart}
            className="w-full riso-btn rounded-xl bg-[var(--riso-accent)] text-[var(--riso-accent-text)] text-sm font-black uppercase tracking-wider"
          >
            Mulai Perjalanan ({birthYear}) →
          </button>
        </section>
      </main>
    </div>
  );
}
