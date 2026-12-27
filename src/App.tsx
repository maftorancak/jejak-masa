import { useState } from 'react';
import {
  formatPPUAsCurrency,
  resolveAvatarAppearance,
  TRAIT_DEFINITIONS,
} from './engine/index.ts';
import { useGameStore, type SaveSlotIndex } from './store/gameStore.ts';
import type {
  CountryCode,
  Difficulty,
  Gender,
  HistoryMode,
  IndonesianRegion,
  SexualOrientation,
} from './types/index.ts';

export function App() {
  const {
    game,
    activeSlot,
    slots,
    lastNotice,
    startNewGame,
    advanceYear,
    loadFromSlot,
    deleteSlot,
    buyAsset,
    addTestSecretFlag,
    exportSaveJSON,
    importSaveJSON,
    clearNotice,
  } = useGameStore();

  const [firstName, setFirstName] = useState('Arya');
  const [lastName, setLastName] = useState('Kusuma');
  const [gender, setGender] = useState<Gender>('male');
  const [orientation, setOrientation] = useState<SexualOrientation>('heterosexual');
  const [country, setCountry] = useState<CountryCode>('ID');
  const [region, setRegion] = useState<IndonesianRegion>('jawa');
  const [difficulty, setDifficulty] = useState<Difficulty>('normal');
  const [historyMode, setHistoryMode] = useState<HistoryMode>('historical_realistic');
  const [startYear, setStartYear] = useState(2015);
  const [startingAge, setStartingAge] = useState(22);
  const [jsonBuffer, setJsonBuffer] = useState('');
  const [showJsonPanel, setShowJsonPanel] = useState(false);

  const focusedChar = game ? game.characters[game.dynasty.focusedCharacterId] : undefined;
  const activeEra = game?.futureEras.find((e) => e.id === game.currentFutureEraId);
  const appearance =
    game && focusedChar
      ? resolveAvatarAppearance(focusedChar.dna, focusedChar.age, game.currentYear)
      : null;

  const handleCreate = (e: React.FormEvent) => {
    e.preventDefault();
    startNewGame(
      {
        firstName,
        lastName,
        gender,
        orientation,
        country,
        region: country === 'ID' ? region : undefined,
        difficulty,
        historyMode,
        startYear,
        startingAge,
      },
      activeSlot,
    );
  };

  const handleExport = () => {
    const json = exportSaveJSON();
    if (json) {
      setJsonBuffer(json);
      setShowJsonPanel(true);
    }
  };

  const handleImport = () => {
    if (!jsonBuffer.trim()) return;
    importSaveJSON(jsonBuffer, activeSlot);
  };

  return (
    <div className="min-h-screen halftone-bg py-4 px-3 flex justify-center">
      <main className="w-full max-w-[430px] flex flex-col gap-3">
        <header className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow">
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="text-lg font-black tracking-tight text-[#1A1614]">
                Jejak Masa <span className="text-[#C83E37]">Sesi 1</span>
              </h1>
              <p className="text-[11px] font-medium text-[#1A1614]/80">
                Harness Tes Engine · Timeline 1950–∞ · 100% Offline
              </p>
            </div>
            {game && (
              <div className="text-right">
                <div className="text-xl font-black text-[#156064]">{game.currentYear}</div>
                <div className="text-[10px] font-bold uppercase tracking-wider">
                  {game.currentYear >= 2027 ? 'FutureEra' : 'Sejarah'}
                </div>
              </div>
            )}
          </div>
        </header>

        {lastNotice && (
          <div className="bg-[#156064] text-[#FFFCF5] border-2 border-[#1A1614] rounded-lg px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 riso-shadow-sm">
            <span>{lastNotice}</span>
            <button
              type="button"
              onClick={clearNotice}
              className="underline text-[11px] shrink-0 cursor-pointer"
            >
              tutup
            </button>
          </div>
        )}

        {/* Slot Penyimpanan 1–3 */}
        <section className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <h2 className="text-xs font-black uppercase tracking-wider">Auto-Save Slots (3)</h2>
            <button
              type="button"
              onClick={() => setShowJsonPanel((v) => !v)}
              className="text-[11px] font-bold underline text-[#156064] cursor-pointer"
            >
              {showJsonPanel ? 'Tutup JSON' : 'Export / Import JSON'}
            </button>
          </div>
          <div className="grid grid-cols-3 gap-2">
            {slots.map((s) => (
              <div
                key={s.slot}
                className={`border-2 border-[#1A1614] rounded-lg p-1.5 text-[10px] ${
                  activeSlot === s.slot ? 'bg-[#FDE68A]' : 'bg-[#F6F1E7]'
                }`}
              >
                <div className="font-black">Slot {s.slot}</div>
                {s.isEmpty ? (
                  <div className="text-[#1A1614]/60">Kosong</div>
                ) : (
                  <>
                    <div className="truncate font-bold">{s.familyName}</div>
                    <div>Th {s.currentYear}</div>
                    <div className="flex gap-1 mt-1">
                      <button
                        type="button"
                        onClick={() => loadFromSlot(s.slot as SaveSlotIndex)}
                        className="px-1.5 py-0.5 bg-[#156064] text-white rounded cursor-pointer"
                      >
                        Muat
                      </button>
                      <button
                        type="button"
                        onClick={() => deleteSlot(s.slot as SaveSlotIndex)}
                        className="px-1.5 py-0.5 bg-[#C83E37] text-white rounded cursor-pointer"
                      >
                        Hps
                      </button>
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>

          {showJsonPanel && (
            <div className="mt-2 flex flex-col gap-1.5">
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={handleExport}
                  className="flex-1 py-1 bg-[#156064] text-white border-2 border-[#1A1614] rounded text-xs font-bold cursor-pointer"
                >
                  Generate Export JSON
                </button>
                <button
                  type="button"
                  onClick={handleImport}
                  className="flex-1 py-1 bg-[#B5651D] text-white border-2 border-[#1A1614] rounded text-xs font-bold cursor-pointer"
                >
                  Import ke Slot {activeSlot}
                </button>
              </div>
              <textarea
                value={jsonBuffer}
                onChange={(e) => setJsonBuffer(e.target.value)}
                rows={4}
                placeholder="Tempel JSON save di sini untuk import..."
                className="w-full border-2 border-[#1A1614] rounded p-1.5 text-[10px] font-mono bg-white"
              />
            </div>
          )}
        </section>

        {/* Form Pembuatan Karakter Baru */}
        <section className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow-sm">
          <h2 className="text-xs font-black uppercase tracking-wider mb-2">
            Buat Karakter Pendiri Baru
          </h2>
          <form onSubmit={handleCreate} className="grid grid-cols-2 gap-2 text-xs">
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Nama Depan</span>
              <input
                value={firstName}
                onChange={(e) => setFirstName(e.target.value)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Marga / Keluarga</span>
              <input
                value={lastName}
                onChange={(e) => setLastName(e.target.value)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Negara</span>
              <select
                value={country}
                onChange={(e) => setCountry(e.target.value as CountryCode)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              >
                <option value="ID">Indonesia (IDR)</option>
                <option value="US">AS (USD)</option>
                <option value="DE">Jerman (EUR)</option>
                <option value="USSR">USSR/Rusia (RUB)</option>
                <option value="BR">Brasil (BRL)</option>
              </select>
            </label>
            {country === 'ID' ? (
              <label className="flex flex-col gap-0.5">
                <span className="font-bold">Wilayah ID</span>
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value as IndonesianRegion)}
                  className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
                >
                  <option value="jawa">Jawa</option>
                  <option value="bali">Bali</option>
                </select>
              </label>
            ) : (
              <label className="flex flex-col gap-0.5">
                <span className="font-bold">Gender</span>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
                >
                  <option value="male">Laki-laki</option>
                  <option value="female">Perempuan</option>
                  <option value="nonbinary">Non-biner</option>
                </select>
              </label>
            )}
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Tahun Mulai</span>
              <input
                type="number"
                min={1950}
                max={2400}
                value={startYear}
                onChange={(e) => setStartYear(Number(e.target.value))}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Usia Awal</span>
              <input
                type="number"
                min={0}
                max={75}
                value={startingAge}
                onChange={(e) => setStartingAge(Number(e.target.value))}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              />
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Kesulitan</span>
              <select
                value={difficulty}
                onChange={(e) => setDifficulty(e.target.value as Difficulty)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              >
                <option value="easy">Easy</option>
                <option value="normal">Normal</option>
                <option value="harsh">Harsh</option>
              </select>
            </label>
            <label className="flex flex-col gap-0.5">
              <span className="font-bold">Mode Sejarah</span>
              <select
                value={historyMode}
                onChange={(e) => setHistoryMode(e.target.value as HistoryMode)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              >
                <option value="historical_realistic">Realistis Sejarah</option>
                <option value="free">Bebas</option>
              </select>
            </label>
            <label className="flex flex-col gap-0.5 col-span-2">
              <span className="font-bold">Orientasi</span>
              <select
                value={orientation}
                onChange={(e) => setOrientation(e.target.value as SexualOrientation)}
                className="border-2 border-[#1A1614] rounded px-2 py-1 bg-white"
              >
                <option value="heterosexual">Heteroseksual</option>
                <option value="homosexual">Homoseksual</option>
                <option value="bisexual">Biseksual</option>
                <option value="asexual">Aseksual</option>
              </select>
            </label>
            <button
              type="submit"
              className="col-span-2 mt-1 py-2 bg-[#C83E37] text-white border-2 border-[#1A1614] rounded-lg font-black riso-shadow-sm cursor-pointer"
            >
              Mulai Dinasti di Slot {activeSlot}
            </button>
          </form>
        </section>

        {/* Panel Simulasi Aktif */}
        {game && focusedChar && (
          <>
            <section className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow">
              <div className="text-[11px] font-bold text-[#156064] mb-1">
                {game.currentHeadline}
              </div>
              {activeEra && (
                <div className="bg-[#F6F1E7] border border-[#1A1614] rounded p-2 text-[10px] mb-2">
                  <div className="font-black text-[#C83E37]">
                    Gelombang #{activeEra.waveIndex}: {activeEra.name}
                  </div>
                  <div>
                    Harapan Hidup: {activeEra.lifeExpectancyDelta >= 0 ? '+' : ''}
                    {activeEra.lifeExpectancyDelta} th · Produktivitas: x{activeEra.productivityModifier}
                  </div>
                  <div>Karier Baru: {activeEra.newCareers.map((c) => c.title).join(', ')}</div>
                  <div>Aset Baru: {activeEra.newAssets.map((a) => a.symbol).join(', ')}</div>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  onClick={() => advanceYear(1, true)}
                  className="py-2 bg-[#156064] text-white border-2 border-[#1A1614] rounded-lg text-xs font-black cursor-pointer"
                >
                  +1 Tahun
                </button>
                <button
                  type="button"
                  onClick={() => advanceYear(5, true)}
                  className="py-2 bg-[#1F4E79] text-white border-2 border-[#1A1614] rounded-lg text-xs font-black cursor-pointer"
                >
                  +5 Tahun
                </button>
                <button
                  type="button"
                  onClick={() => advanceYear(15, true)}
                  className="py-2 bg-[#C83E37] text-white border-2 border-[#1A1614] rounded-lg text-xs font-black cursor-pointer"
                >
                  +15 Th (2027+)
                </button>
              </div>
            </section>

            <section className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow-sm text-xs">
              <div className="flex justify-between items-start gap-2">
                <div>
                  <h3 className="font-black text-sm">
                    {focusedChar.firstName} {focusedChar.lastName}
                  </h3>
                  <div className="text-[11px]">
                    Usia {focusedChar.age} th · Gen {focusedChar.generation} ·{' '}
                    {focusedChar.isAlive ? 'Hidup' : 'Wafat'}
                  </div>
                  {appearance && (
                    <div className="text-[10px] text-[#1A1614]/80 font-mono mt-0.5">
                      DNA: {appearance.dnaHash} · Tahap: {appearance.stage} · Uban:{' '}
                      {Math.round(appearance.grayCoverage * 100)}%
                    </div>
                  )}
                </div>
                <div className="text-right">
                  <div className="text-[10px] font-bold">Dompet Pribadi</div>
                  <div className="font-black text-[#156064]">
                    {focusedChar.personalCashPPU.toFixed(1)} PPU
                  </div>
                  <div className="text-[10px]">
                    {formatPPUAsCurrency(focusedChar.personalCashPPU, game.currency)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-4 gap-1.5 mt-2 text-center text-[10px]">
                <div className="border border-[#1A1614] rounded p-1 bg-[#F6F1E7]">
                  <div className="font-bold">HP</div>
                  <div className="font-black">{Math.round(focusedChar.stats.health)}</div>
                </div>
                <div className="border border-[#1A1614] rounded p-1 bg-[#F6F1E7]">
                  <div className="font-bold">Mood</div>
                  <div className="font-black">{Math.round(focusedChar.stats.happiness)}</div>
                </div>
                <div className="border border-[#1A1614] rounded p-1 bg-[#F6F1E7]">
                  <div className="font-bold">Rep</div>
                  <div className="font-black">{Math.round(focusedChar.stats.reputation)}</div>
                </div>
                <div className="border border-[#1A1614] rounded p-1 bg-[#F6F1E7]">
                  <div className="font-bold">Stigma</div>
                  <div className="font-black">{Math.round(focusedChar.stats.stigma)}</div>
                </div>
              </div>

              {focusedChar.traitSummaryAt18 && (
                <div className="mt-2 p-2 bg-[#F6F1E7] border border-[#1A1614] rounded text-[10px]">
                  <div className="font-bold">
                    Your thing:{' '}
                    {focusedChar.traitSummaryAt18.yourThing
                      .map((id) => TRAIT_DEFINITIONS[id].labelId)
                      .join(', ')}
                  </div>
                  <div>
                    Hard going:{' '}
                    {focusedChar.traitSummaryAt18.hardGoing
                      .map((id) => TRAIT_DEFINITIONS[id].labelId)
                      .join(', ')}
                  </div>
                </div>
              )}

              <div className="flex gap-2 mt-2">
                <button
                  type="button"
                  onClick={() => buyAsset(focusedChar.id, 'idx_bluechip', 1)}
                  className="flex-1 py-1 bg-[#156064] text-white border border-[#1A1614] rounded text-[10px] font-bold cursor-pointer"
                >
                  Beli 1x NUSX
                </button>
                <button
                  type="button"
                  onClick={() => addTestSecretFlag(focusedChar.id)}
                  className="flex-1 py-1 bg-[#B5651D] text-white border border-[#1A1614] rounded text-[10px] font-bold cursor-pointer"
                >
                  + Secret Flag (Echo)
                </button>
              </div>

              <div className="mt-2 text-[10px] border-t border-[#1A1614]/20 pt-2">
                <div>
                  Kas Keluarga: <b>{game.dynasty.familyTreasuryPPU.toFixed(1)} PPU</b> · Slot Aktif:{' '}
                  <b>{game.dynasty.activeCharacterIds.length}/4</b> · Redenominasi:{' '}
                  <b>{game.currency.redenominationHistory.length}x</b> (exp {game.currency.denomExponent})
                </div>
                <div>
                  FIRE Progress: <b>{focusedChar.fireStatus.progressPct}%</b> · Holdings:{' '}
                  <b>{focusedChar.holdings.length}</b> · MemoryFlags:{' '}
                  <b>{Object.keys(game.memoryFlags).length}</b>
                </div>
                <div>
                  Integrity Validator:{' '}
                  <b className={game.lastIntegrityReport?.isValid ? 'text-[#156064]' : 'text-[#C83E37]'}>
                    {game.lastIntegrityReport?.isValid ? 'VALID' : 'ERROR'}
                  </b>{' '}
                  (fixes: {game.lastIntegrityReport?.fixesApplied.length ?? 0}, warnings:{' '}
                  {game.lastIntegrityReport?.warnings.length ?? 0})
                </div>
              </div>
            </section>

            <section className="bg-[#FFFCF5] border-2 border-[#1A1614] rounded-xl p-3 riso-shadow-sm">
              <h3 className="text-xs font-black uppercase tracking-wider mb-1.5">
                Log Peristiwa Terbaru
              </h3>
              <ul className="flex flex-col gap-1.5 max-h-56 overflow-y-auto text-[11px]">
                {game.lifeLog.slice(0, 12).map((entry) => (
                  <li key={entry.id} className="border-b border-[#1A1614]/15 pb-1">
                    <span className="font-black text-[#156064]">[{entry.year}]</span>{' '}
                    <span className="font-bold">{entry.title}</span>
                    <div className="text-[10px] text-[#1A1614]/80">{entry.detail}</div>
                  </li>
                ))}
              </ul>
            </section>
          </>
        )}
      </main>
    </div>
  );
}
export default App;
