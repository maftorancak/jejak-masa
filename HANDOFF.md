# HANDOFF — Jejak Masa: Life Simulator

> **Status Terakhir**: **SESI 1 SELESAI** (Pondasi Engine & Validasi State)
> **Build Terakhir**: `npm run build` (`tsc -b && vite build`) — **LULUS (0 error)**
> **Smoke Test**: Simulasi headless 1995 → 2160 (165 tahun) lulus — 7 `FutureEra`, 2x redenominasi Rupiah (`denomExponent: 6`), krisis 1998/2020 aktif, ringkasan usia 18 terpicu, eksposur `MemoryFlag` rahasia terpicu, properti > 2 unit berhasil, `IntegrityReport.isValid === true`.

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

---

## Konvensi Wajib untuk Sesi Berikutnya
- Gunakan **import ekstensi `.ts`** pada impor antar-modul TypeScript di `src/` agar kompatibel dengan `tsc -b` maupun Node `--experimental-strip-types`.
- Jangan merombak skema `src/types/` dan engine `src/engine/` tanpa alasan kuat; tambahkan tipe baru secara aditif.
- Semua nilai ekonomi internal wajib dalam **PPU** (konversi ke mata uang lokal hanya lewat `formatPPUAsCurrency`).
- Selalu akhiri sesi dengan `npm run build` (0 error), update `HANDOFF.md`, lalu commit & push ke `main`.

## Checklist Berikutnya
- [ ] **SESI 2A**: Data JSON katalog nama/budaya (ID Jawa/Bali, US, DE, USSR, BR), 32 karier (9 rumpun × 5 level termasuk Underworld 18+), jurusan pendidikan/BLK/sertifikasi, dan aset pasar.
- [ ] **SESI 2B**: `src/data/news.json` (1950–2026), bank event bercabang (`src/data/events/`), `echoes.json`, `future_templates.json`, dan `src/data/index.ts`.
- [ ] **SESI 3**: UI Risograph SVG Avatar Renderer (6 tahap usia + halftone) & layout mobile portrait 9:16 penuh.
