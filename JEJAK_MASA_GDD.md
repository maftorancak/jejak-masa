# Jejak Masa: Life Simulator — Game Design Document (GDD)

> Dokumen ringkasan spesifikasi inti untuk pengembangan **Jejak Masa: Life Simulator**.
> Platform: Mobile Portrait 9:16 (Web/PWA) · 100% Offline · Tanpa Iklan · Tanpa Batas Giliran
> Stack: React + TypeScript + Vite + Tailwind CSS + Zustand

---

## 1. Timeline Tanpa Batas (`1950–∞`)
- **Era Sejarah (`1950–2026`)**: Menggunakan catatan sejarah, inflasi Rupiah nyata, dan krisis besar (**1998** Krismon, **2008** Krisis Finansial Global, **2020** Pandemi Global) serta perubahan teknologi dan budaya.
- **Era Masa Depan (`2027–∞`)**: Berjalan selamanya tanpa batas giliran melalui `futureEngine`.
  - Menghasilkan **gelombang era prosedural** tiap **15–25 tahun** secara deterministik berdasarkan seed.
  - Setiap `FutureEra` wajib memiliki **minimal 1 rule modifier nyata**:
    - Modifikator **harapan hidup** (`lifeExpectancyDelta`)
    - **Karier & jurusan baru** (`newCareerIds`, `newMajorIds`)
    - **Instrumen investasi baru** (`newAssetIds`)
    - **Krisis / guncangan era** (`crisisModifier`)
    - Opsional: modifikator inflasi, imbal hasil pasar, produktivitas, atau keterbukaan sosial.

## 2. Mode Dunia & Aturan Main
- **Wilayah / Negara**:
  - **Indonesia** (Fokus Jawa & Bali, mata uang **Rupiah / IDR**)
  - **Amerika Serikat** (`US`, USD)
  - **Jerman** (`DE`, EUR/DEM)
  - **Uni Soviet / Rusia** (`USSR`, SUR/RUB)
  - **Brasil** (`BR`, BRL)
- **Tingkat Kesulitan**: `easy` | `normal` | `harsh`
- **Mode Sejarah**:
  - `historical_realistic` (*Mode Realistis Sejarah*): Norma sosial, hukum pernikahan/LGBT, dan akses pendidikan/karier mengikuti konteks era.
  - `free` (*Mode Bebas*): Fleksibilitas penuh terhadap orientasi, pernikahan, dan jalur karier lintas era.

## 3. Visual Modular Risograph SVG + CSS Halftone
- **Gaya Visual**: Bold ink contour, bayangan duotone ala cetakan Risograph + pola CSS Halftone, kontras teks **WCAG >= 4.5:1**.
- **`AvatarDNA` Unik per Seed**:
  - Tidak ada 2 karakter identik (dijamin oleh hash deterministik + registry DNA unik).
  - **Pewarisan Genetik** orang tua → anak dengan mutasi terkendali dan **variasi antar-saudara**.
  - Ciri wajah modular: warna kulit, bentuk wajah, mata, alis, hidung, mulut, bentuk telinga, ciri khusus (tahi lalat, lesung pipit, bekas luka, bintik wajah).
  - Aksesori & budaya: hijab / non-hijab, kacamata, gaya rambut mengikuti dekade.
- **6 Tahap Perubahan Usia**:
  1. `0–5` — Balita (`toddler`)
  2. `6–12` — Anak-anak (`child`)
  3. `13–17` — Remaja (`teen`)
  4. `18–35` — Dewasa Muda (`young_adult`)
  5. `36–59` — Paruh Baya (`middle_adult`) — memunculkan **uban & garis halus mulai usia 45+**
  6. `60+` — Lansia (`senior`)

## 4. Sistem 24 Traits (4 Kategori, Pasangan Lawan)
- Total **24 Traits** yang terbagi dalam **4 kategori** (6 traits = 3 pasang kutub berlawanan per kategori):
  1. **Kepribadian & Temperamen** (Temperament)
  2. **Kognitif & Etos Kerja** (Mindset)
  3. **Sosial & Relasi** (Social)
  4. **Nilai & Gaya Hidup** (Values)
- Terbentuk dari kelahiran (bakat/genetik) dan pola asuh orang tua.
- **Ringkasan Usia 18**: Menghasilkan profil *"Your thing"* (keunggulan) dan *"Hard going"* (tantangan utama).
- Dapat **bergeser secara bertahap** saat dewasa akibat pilihan hidup, karier, trauma, atau hubungan.

## 5. Mesin Dampak & Kesinambungan
- **`MemoryFlag`**:
  - `visibility`: `'public' | 'secret'`
  - `intensity`: `1 | 2 | 3`
  - **Peluang rahasia terbongkar tiap tahun** berdasarkan intensitas, umur rahasia, status sosial, dan paparan.
- **Echoes from the Past**:
  - Flag yang tersimpan dapat memicu konsekuensi jangka panjang bertahun-tahun kemudian — **termasuk lintas generasi ke anak, cucu, dan cicit**.
  - Mendukung rantai kausalitas (`parentEchoId`), cooldown, dan batas jumlah pemicuan.

## 6. Multi-Karakter Pohon Keluarga (Dinasti)
- Maksimal **4 karakter Aktif** dalam satu waktu (dapat dikelola penuh setiap tahun).
- Anggota keluarga lainnya berjalan **Pasif (auto-pilot)** mengikuti kepribadian, karier, dan hubungan mereka.
- Tombol **"Otomatis Tahun Ini"** untuk menyelesaikan giliran anggota aktif yang belum bertindak atau mempercepat tahun.
- Pemisahan **Dompet Pribadi** (`personalCashPPU`) vs **Kas Keluarga** (`familyTreasuryPPU`).
- **Bisnis Keluarga Bersama** dengan kepemilikan saham, omzet, dan suksesi.
- **Transisi Generasi Tanpa Jeda** saat karakter meninggal (pindah ke ahli waris/anak/pasangan sesuai **surat wasiat**).

## 7. Investasi Real & Ekonomi
- **Purchasing Power Unit (`PPU`)** sebagai satuan nilai internal (anti-overflow hingga tahun `2150+`).
- **Redenominasi Rupiah Otomatis**: Saat harga nominal melebihi ambang keterbacaan (mis. 1.000:1), sistem melakukan redenominasi tampil (`denomExponent`) tanpa menghilangkan daya beli nyata pemain.
- **Pasar Tahunan Real**:
  - Harga pasar dinamis per instrumen (saham, obligasi, emas, kripto era modern, properti, aset masa depan).
  - Melacak `quantity`, `avgBuyPricePPU`, **unrealized P&L**, dan **dividen / pendapatan sewa**.
  - **Properti tanpa batas 2 unit** (pemain dapat mengakumulasi banyak properti).
- **FIRE** (*Financial Independence, Retire Early*) berdasarkan rasio passive income / aset terhadap biaya hidup tahunan.
- **Legacy Projects**: Yayasan, Sekolah, Rumah Sakit, dan Menara Keluarga yang memberi efek prestise, buff generasi, dan catatan sejarah dinasti.

## 8. Pendidikan & 32 Karier (9 Rumpun, 5 Level)
- **Pendidikan**: SMA / SMK berjurusan, D3–S3, kelas malam (sambil bekerja), beasiswa, serta BLK / sertifikasi profesi.
- **32 Karier** terbagi dalam **9 Rumpun**, masing-masing **5 level jenjang**:
  1. Pemerintahan & Hukum
  2. Teknologi & Rekayasa
  3. Kesehatan & Sains
  4. Bisnis, Keuangan & Manajemen
  5. Pendidikan & Akademik
  6. Kreatif, Media & Budaya
  7. Manufaktur, Pertanian & Jasa
  8. Olahraga, Keamanan & Lapangan
  9. **Dunia Bawah / Underworld (Khusus Usia 18+):**
     - Penari Klub Malam / Stripper
     - Mafia / Sindikat Kriminal
     - PSK / Escort
     - Dilengkapi risiko **kesehatan, hukum, penjara, stigma**, mekanisme **pencucian uang**, mode `'secret'` vs `'public'` (risiko terbongkar), dan **exit strategy** kembali ke kehidupan sah.

## 9. Cinta, LGBT & Multi-Pasangan
- **3 kandidat pasangan** sesuai orientasi seksual dan konteks era (memperhitungkan *Mode Realistis Sejarah* vs *Mode Bebas*).
- **Restu mertua**, skala **resepsi**, pemilihan **marga / nama keluarga**.
- Pasangan mandiri dapat dimasukkan ke salah satu dari **4 slot Karakter Aktif**.
- **Poligami / Poliamori**:
  - **Bar keharmonisan antar-pasangan**
  - Sistem **izin pasangan**
  - Alokasi **nafkah & waktu**
  - Pilihan tempat tinggal (**rumah terpisah** vs **rumah bersama**)
- Mantan pasangan, kemungkinan **rujuk**, perceraian, **adopsi anak**, gaya **pola asuh**, dan **surat wasiat**.

---

## Arsitektur Teknis (Sesi 1)
- `src/types/`: Seluruh skema TypeScript ketat (`avatar.ts`, `memory.ts`, `economy.ts`, `career.ts`, `world.ts`, `character.ts`, `gameState.ts`, `index.ts`).
- `src/engine/`: Engine murni deterministik tanpa ketergantungan React (`rng.ts`, `traits.ts`, `avatarGenetics.ts`, `futureEngine.ts`, `marketEngine.ts`, `echoEngine.ts`, `dynastyEngine.ts`, `integrityValidator.ts`, `turnProcessor.ts`, `index.ts`).
- `src/store/gameStore.ts`: Zustand store dengan auto-save `localStorage` **3 slot** + **Export / Import JSON**.
- `src/App.tsx`: Harness tes minimal untuk membuat karakter dan memajukan tahun melewati `2027+`.
