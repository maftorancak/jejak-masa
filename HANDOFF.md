# HANDOFF — Jejak Masa: Life Simulator

> **Status Terakhir**: **SESI 3 SELESAI** (Visual Risograph SVG Avatar, Ilustrasi, Stempel, Tema Dekade + Dark Mode WCAG AA, Web Audio SFX, & UI Card Stack Mobile 9:16) — engine Sesi 1 (`src/types/`, `src/engine/`) & JSON Sesi 2A/2B (`src/data/`) utuh tidak diubah
> **Build Terakhir**: `npm run build` (`tsc -b && vite build`) — **LULUS (0 error, 1.45s)** · `npm run typecheck` **LULUS (0 error)**
> **Validasi Kontras**: 48/48 pasangan teks & tombol pada 6 tema dekade × Light/Dark lulus **WCAG AA (>= 4.5:1, min teks 8.35:1)**.

---

## Sesi 4

- Echo katalog aktif (`src/store/echoCatalog.ts`); aturan dengan id/pemicu yang sama dengan bawaan engine dilewati.
- Bug diperbaiki: aksi pada karakter wafat (mis. punya anak) kini diabaikan (penjaga di akhir `gameStore.ts`).
- `tests/sim.test.ts` (`npm test`): 1970→2130 pada 4 seed, warisan, almarhum, 3 slot, Export/Import.
- Capacitor Android (`capacitor.config.ts`, `android/`, portrait lock, ikon/splash vektor) dan `.github/workflows/build-apk.yml` (panduan unduh di README).
- Belum diverifikasi: overflow 360px di browser, build Gradle (baru akan jalan di GitHub Actions), APK di HP.

---

## V1.6 — UI/UX, KTP, 4 Latar Wilayah

- Header baru (`TopBar.tsx`), navigasi bawah dengan tombol `+` (`BottomNav.tsx`), menu ☰. Halaman Cerita dibuka lewat header/nama atau "‹ Cerita".
- KTP: `Character.hasKtp`, event `ktp_17` + aksi `urusKtp` (`src/store/ktp.ts`). Investasi butuh usia 17+ dan KTP (negara lain: cukup usia), dijaga di akhir `gameStore.ts`.
- Wilayah: `src/data/regions.ts` (kota, nama, panggilan, narasi); `originRegion` & `originCity` pada karakter. Migrasi save lama di `integrityValidator.ts`.
- Tes baru: `tests/v16.test.ts`.
- Belum diverifikasi: APK di HP, tombol back fisik Android.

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

### Berita, Bank Event & Loader (`src/data/` — Sesi 2B)
- `src/data/news.json` — 77 tahun berita sejarah lengkap **1950–2026** (Indonesia Jawa & Bali + dunia, termasuk krisis 1965/1973/1998/2008/2020, mudik Lebaran, Nyepi, teknologi & budaya) lengkap dengan `economyTag` dan `illustrationCategory`.
- `src/data/events/childhood_teen.json` — 8 event bercabang (balita, pola asuh, dilema ujian, cinta monyet, ciuman pertama, pemberontakan remaja, SMA vs SMK, ringkasan usia 18).
- `src/data/events/career_crisis.json` — 10 event bercabang (dilema kerja lintas rumpun, promosi, PHK, krisis ekonomi, bisnis keluarga, FIRE/pensiun dini, Legacy Projects).
- `src/data/events/romance_family.json` — 10 event bercabang (cara bertemu sesuai era, restu mertua, skala resepsi & marga, LGBT Mode Realistis Sejarah vs Bebas, poligami/poliamori & izin, konflik nafkah/waktu, cerai/rujuk, adopsi, surat wasiat, event silang multi-karakter).
- `src/data/events/underworld_18plus.json` — 6 event khusus usia `18+` (Penari Klub Malam/Stripper, Mafia/Sindikat Kriminal, PSK/Escort, pencucian uang, penggerebekan & penjara, mode `'secret'` vs `'public'`, serta *exit strategy*).
- `src/data/events/echoes.json` — 15 `EchoRule` lintas generasi (`generationOffset: 0..3`, termasuk rantai `parentEchoId` dari masa lalu ke anak/cucu/cicit).
- `src/data/events/future_templates.json` — template prosedural `2027–∞` (8 berita, 4 event teknologi/sosial/krisis, 6 krisis, 10 profesi).
- `src/data/index.ts` — loader bertipe TypeScript ketat:
  - Dataset: `TRAITS_DATA`, `TRAIT_CATALOG`, `EDUCATION_DATA`, `CAREERS_DATA`, `CAREER_CATALOG`, `MARKETS_DATA`, `MARKET_INSTRUMENTS`, `ASSETS_DATA`, `LEGACY_PROJECT_TEMPLATES`, `INFLATION_DATA`, `INFLATION_YEARS`, `NEWS_DATA`, `HISTORICAL_NEWS`, `EVENT_MODULES`, `ALL_BRANCHED_EVENTS`, `ECHO_RULES_CATALOG`, `FUTURE_TEMPLATES`.
  - Helper lookup: `getNewsForYear`, `getInflationForYear`, `getCareerById`, `getTraitCatalogEntry`, `getEventsByModule`, `getEligibleEventsForAge`, `getFutureNewsTemplatesByTheme`, `getEchoRulesByFlagKey`.

---

### Visual Risograph, Tema Dekade & UI Mobile 9:16 (Sesi 3)
- `src/components/avatar/`:
  - `ModularAvatarSVG.tsx` — renderer SVG modular dari `AvatarDNA` (kontur tinta tegas, bayangan offset duotone risograph, halftone, seluruh bentuk wajah/mata/alis/hidung/mulut/ciri khas, hijab/non-hijab, kacamata/holo_lens, rambut wajah, gaya rambut dekade 1950–2040+, uban & garis halus 45+).
  - `outfitResolver.ts` — 6 tahap usia (melambat di `biotech_longevity` / bonus harapan hidup era masa depan) & seragam profesi (SD/SMP/SMA/SMK/kampus, ASN/PNS, dokter/perawat, TNI/Polisi, ojol, klub malam, mafia, escort, tahanan, teknologi/future).
  - `expressionResolver.ts` — ekspresi mood/kesehatan/stres/penjara/rahasia.
- `src/components/illustrations/`:
  - `HeaderEventSVG.tsx`, `AssetSilhouetteSVG.tsx`, `StampOverlay.tsx` (`KRISIS`, `LUCKY YEAR`, `RAHASIA`, `ECHO`, `ERA BARU`, `TERBONGKAR`, `FIRE`, `LUNAS`).
- `src/utils/decadeTheme.ts` & `src/index.css` — 6 tema reaktif dekade (`1950–60an` sepia, `70an` zaitun, `80an` mustard/teal/bata, `90an` pop-retro, `2000–2029` editorial bersih, `2030+` retro-futurism) + halftone CSS + Dark Mode otomatis/manual (`auto`/`light`/`dark`) lulus kontras WCAG AA (48/48 pasangan).
- `src/utils/soundEngine.ts` — sintesis efek suara halus Web Audio API dengan tombol mute tersimpan di `localStorage`.
- `src/store/uiHelpers.ts` & tambahan aditif `src/store/gameStore.ts` — metadata UI tersimpan per slot (`jejak_masa_meta_slot_1..3` + ikut Export/Import JSON) & aksi penuh untuk event bercabang, aksi cepat gratis, pendidikan/sertifikasi, 32 karier/underworld/bisnis/side hustle, kencan 3 kandidat/poligami/anak/adopsi/wasiat, pasar lengkap/properti tanpa batas/kendaraan/pusaka/Legacy Projects/Kas Keluarga.
- `src/components/ui/`: `CharacterCreator.tsx`, `TopBar.tsx`, `ActiveCharacterStrip.tsx`, `BottomNav.tsx`, `TabYear.tsx`, `TabCareer.tsx`, `TabFamily.tsx`, `TabArchive.tsx`, `SaveDrawer.tsx`, dan `src/App.tsx`.

---

## Konvensi Wajib untuk Sesi Berikutnya
- Gunakan **import ekstensi `.ts`** pada impor antar-modul TypeScript di `src/` agar kompatibel dengan `tsc -b` maupun Node `--experimental-strip-types`.
- Jangan merombak skema `src/types/`, engine `src/engine/`, dan JSON Sesi 2A/2B tanpa alasan kuat; tambahkan fitur baru secara aditif.
- Semua nilai ekonomi internal wajib dalam **PPU** (konversi ke mata uang lokal hanya lewat `formatPPUAsCurrency`).
- Selalu akhiri sesi dengan `npm run build` (0 error), update `HANDOFF.md`, lalu commit & push ke `main`.

## Checklist Berikutnya
- [x] **SESI 1**: Pondasi engine, skema TS, Zustand store 3-slot, & harness tes 2027+.
- [x] **SESI 2A**: Data JSON inti (`traits.json`, `education.json`, `careers.json`, `markets.json`, `assets.json`, `inflation.json`).
- [x] **SESI 2B**: `news.json` (1950–2026), bank event bercabang (`src/data/events/`), `echoes.json`, `future_templates.json`, dan `src/data/index.ts`.
- [x] **SESI 3**: Visual Risograph SVG Avatar, Ilustrasi & Stempel, Tema Dekade + Dark Mode WCAG AA, Web Audio SFX, & UI Card Stack Mobile Portrait 9:16 lengkap (4 tab + CharacterCreator + SaveDrawer).
- [ ] **SESI 4 — QA Visual Browser, PWA Offline, Balancing & Polish Akhir**:
  - [ ] Uji end-to-end di browser mobile viewport `390×844` (pembuatan karakter → 1950s–2030s+ → event bercabang → 18+ Underworld → pohon keluarga & poligami → investasi & properti > 2 unit → wafat & transisi generasi).
  - [ ] Integrasi manifest PWA (`vite-plugin-pwa` / service worker offline 100%) & ikon aplikasi.
  - [ ] Code-splitting Vite (`manualChunks` untuk dataset JSON agar chunk utama < 500 kB) & balancing ekonomi/echoes.
  - [ ] Audit aksesibilitas akhir, `npm run build` (0 error), commit & push ke `main`.
