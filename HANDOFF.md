# HANDOFF — Jejak Masa: Life Simulator

> **Status Terakhir**: **SESI 2A SELESAI** (Data Inti `src/data/*.json`) — kode Sesi 1 utuh tidak diubah
> **Build Terakhir**: `npm run build` (`tsc -b && vite build`) — **LULUS (0 error)**
> **Smoke Test**: Simulasi headless Sesi 1 (1995 → 2160) lulus; validasi JSON Sesi 2A lulus (24 traits, 12 pasang, 8 jenjang pendidikan, 32 karier × 9 rumpun × 5 level termasuk 3 Underworld 18+, 17 instrumen pasar, 9 properti, 8 kendaraan, 6 Things with a Story, 4 Legacy Projects, 77 tahun inflasi 1950–2026).

---

## Struktur File yang Sudah Dibuat (Sesi 1)

### Dokumen & Konfigurasi
- `JEJAK_MASA_GDD.md` — Ringkasan spesifikasi penuh game design.
- `package.json` — React 19, TypeScript 5.7, Vite 6, Tailwind CSS v4 (`@tailwindcss/vite`), Zustand 5.
- `tsconfig.json`, `tsconfig.app.json`, `tsconfig.node.json` — Strict mode aktif.
- `vite.config.ts`, `index.html`, `.gitignore` (`node_modules/` dan `dist/` diabaikan).
- `src/index.css`, `src/main.tsx`, `src/vite-env.d.ts`.

### Skema Tipe Ketat (`src/types/`)
- `src/types/avatar.ts` — `AvatarDNA`, `ResolvedAvatarAppearance`, `AgeStage` (6 tahap), `RisographPalette`, `HairStyleId`, `HijabStyle`, `GlassesStyle`, `FacialFeature`, dll.
- `src/types/memory.ts` — `MemoryFlag` (`'public' | 'secret'`, `intensity: 1 | 2 | 3`), `EchoRule`, `EchoResolution`, `LifeLogEntry`.
- `src/types/world.ts` — `CountryCode`, `IndonesianRegion`, `Difficulty`, `HistoryMode`, `FutureEra`, `CrisisModifier`, `HistoricalYearSnapshot`, `CurrencyState`, `RedenominationEvent`.
- `src/types/economy.ts` — `MarketAsset`, `Holding` (`avgBuyPricePPU`, `unrealizedPnLPPU`, `totalYieldEarnedPPU`, properti tanpa batas 2 unit), `LegacyProject`, `FamilyBusiness`, `WillDocument`, `FireStatus`.
- `src/types/career.ts` — `EducationState`, `CareerClusterId` (1–9), `CareerState` (level 1–5), `UnderworldState` (mode `'secret' | 'public'`, heat, pencucian uang, penjara, exit strategy).
- `src/types/character.ts` — `TraitId` (24 traits, 4 kategori), `TraitScoreMap`, `TraitSummaryAt18`, `RelationshipLink`, `PolyHarmonyState`, `CharacterStats`, `Character`.
- `src/types/gameState.ts` — `GameState`, `DynastyState` (maks. 4 `activeCharacterIds`), `WorldSettings`, `IntegrityReport`, `NewGameConfig`, `SaveSlotSummary`, konstanta (`MAX_ACTIVE_CHARACTERS = 4`, `FUTURE_START_YEAR = 2027`, `SAVE_SLOT_COUNT = 3`).
- `src/types/index.ts` — Barrel export.

### Pure TypeScript Engines (`src/engine/`)
- `src/engine/rng.ts` — `DeterministicRNG` (Mulberry32 serializable), `clamp`, `roundTo`, `hashString`, `mixSeed`.
- `src/engine/traits.ts` — 24 traits berpasangan (`TRAIT_PAIRS`, `TRAIT_DEFINITIONS`), `PARENTING_DRIFT`, `generateInitialTraits`, `applyTraitDrift`, `normalizeTraitPairs`, `summarizeTraitsAt18`.
- `src/engine/avatarGenetics.ts` — `generateUniqueAvatarDNA` (dijamin unik via `usedDnaHashes` + pewarisan + variasi saudara + palet Risograph WCAG >= 4.5:1), `resolveAvatarAppearance` (6 tahap usia, uban & garis halus mulai 45+), `getAgeStage`, `resolveHairStyleForYear`.
- `src/engine/futureEngine.ts` — `getHistoricalYearSnapshot` (1950–2026: 1965–66, 1973–74, 1997–98, 2008–09, 2020–21), `generateNextFutureEra` (gelombang 15–25 tahun + modifier harapan hidup, karier/jurusan/aset baru, krisis), `ensureFutureEraForYear` (`2027–∞`), `isFutureCrisisActive`.
- `src/engine/marketEngine.ts` — `createInitialCurrencyState`, `advanceCurrencyWithInflation` (PPU anti-overflow + redenominasi otomatis), `formatPPUAsCurrency`, `createInitialMarketAssets`, `injectFutureEraAssets`, `advanceMarketPrices`, `syncHoldingsAndPayYield`, `computeFireStatus`, `buyAssetForCharacter`, `sellHoldingForCharacter`.
- `src/engine/echoEngine.ts` — `DEFAULT_ECHO_RULES`, `createMemoryFlag`, `calculateAnnualExposureChance`, `processSecretsAndEchoes` (rahasia terbongkar + Echoes lintas generasi).
- `src/engine/dynastyEngine.ts` — `promoteCharacterToActive` (maks. 4 Aktif), `updatePolyHarmony`, `runAutoPilotForCharacter`, `advanceDynastyAssets`, `getDynastyLifeExpectancyBonus`, `executeWillAndSuccession`, `normalizeWillDocument`.
- `src/engine/integrityValidator.ts` — `validateAndRepairGameState` (End-of-Year Integrity Validator).
- `src/engine/turnProcessor.ts` — `createInitialGameState`, `processYearTurn`.
- `src/engine/index.ts` — Barrel export.

### State Store & Harness UI
- `src/store/gameStore.ts` — Zustand store (`useGameStore`) dengan auto-save `localStorage` **3 slot** (`jejak_masa_save_slot_1..3`), `exportSaveJSON`, `importSaveJSON`, aksi uji cepat.
- `src/App.tsx` — Harness tes minimal (mobile portrait 9:16) untuk membuat karakter, memajukan tahun melewati `2027+`, beli aset, tambah secret flag, cek `IntegrityReport`, kelola 3 slot simpan & Export/Import JSON.

### Data Inti (`src/data/` — Sesi 2A)
- `src/data/traits.json` — 24 traits (4 kategori, 12 pasang lawan), teks `'Your thing'`/`'Hard going'`, dampak ke karier, investasi, & relasi.
- `src/data/education.json` — SD/SMP/SMA (IPA/IPS/Bahasa)/SMK berjurusan/D3/S1/S2/S3, beasiswa, aturan kelas malam, 8 BLK/sertifikasi, dan 7 jurusan masa depan `2027+`.
- `src/data/careers.json` — **32 jalur karier** dalam 9 rumpun × 5 level (termasuk Rumpun 9 usia 18+: `underworld_nightclub_dancer`, `underworld_syndicate_mafia`, `underworld_escort_worker` dengan mode rahasia/terbuka, pencucian uang, risiko kesehatan/hukum/stigma, dan `exitStrategy`) + 10 `futureCareerTemplates`.
- `src/data/markets.json` — 17 instrumen investasi lintas era (emas, deposito, koperasi, obligasi, saham sektor, reksa dana, kripto, startup, obligasi iklim/biotek/AI/antariksa).
- `src/data/assets.json` — kebijakan properti tanpa batas 2 unit, 9 properti, 8 kendaraan, 6 *Things with a Story*, dan 4 *Legacy Projects* (Yayasan, Sekolah, RS, Menara Keluarga).
- `src/data/inflation.json` — koefisien inflasi & `cpiIndex` historis Indonesia lengkap 77 tahun (`1950–2026`, termasuk sanering 1965 & Krismon 1998).

---

## Konvensi Wajib untuk Sesi Berikutnya
- Gunakan **import ekstensi `.ts`** pada impor antar-modul TypeScript di `src/` agar kompatibel dengan `tsc -b` maupun Node `--experimental-strip-types`.
- Jangan merombak skema `src/types/` dan engine `src/engine/` tanpa alasan kuat; tambahkan tipe baru secara aditif.
- Semua nilai ekonomi internal wajib dalam **PPU** (konversi ke mata uang lokal hanya lewat `formatPPUAsCurrency`).
- Selalu akhiri sesi dengan `npm run build` (0 error), update `HANDOFF.md`, lalu commit & push ke `main`.

## Checklist Berikutnya
- [x] **SESI 1**: Pondasi engine, skema TS, Zustand store 3-slot, & harness tes 2027+.
- [x] **SESI 2A**: Data JSON inti (`traits.json`, `education.json`, `careers.json`, `markets.json`, `assets.json`, `inflation.json`).
- [ ] **SESI 2B**: `src/data/news.json` (1950–2026), bank event bercabang (`src/data/events/`), `echoes.json`, `future_templates.json`, dan `src/data/index.ts`.
- [ ] **SESI 3**: UI Risograph SVG Avatar Renderer (6 tahap usia + halftone) & layout mobile portrait 9:16 penuh.
