# Jejak Masa: Life Simulator


## Unduh APK Android

1. Buka repo di GitHub → tab **Actions** → workflow **Build APK** (jalan otomatis saat push ke `main`, atau tombol **Run workflow**).
2. Pilih run terbaru yang bercentang hijau, gulir ke **Artifacts**, unduh `app-debug` (harus login GitHub).
3. Ekstrak ZIP, buka `app-debug.apk` di HP, lalu izinkan "Install dari sumber tidak dikenal".

> APK debug bisa bertanda tangan berbeda di tiap run. Jika pembaruan ditolak, **Export JSON** dulu, hapus aplikasi lama, pasang yang baru, lalu **Import**.

Lokal: `npm test`, `npm run build`, `npx cap sync android`.
