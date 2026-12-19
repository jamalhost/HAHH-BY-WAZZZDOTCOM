# HAH?! — Indonesian Gen Z Quiz Game

**THINK. GUESS. WHAT?!**  
Game kuis kasual berbahasa Indonesia yang lucu, absurd, cepat, dan kompetitif untuk Gen Z.

## Fitur Utama

- **1.064+ Soal Orisinal Indonesia** di 12 kategori: Pengetahuan Umum (150), Logika (150), Indonesia Banget (120), Meme & Budaya Internet (100), Tebak Kata (100), Sains & Teknologi (100), Sejarah & Geografi (100), Matematika Ringan (80), Teliti & Observasi (50), Random Knowledge (50), Absurd (32), dan Refleks (32).
- **World Challenge (195 Negara)**: Tebak Bendera (SVG tajam offline via `flag-icons`), Tebak Ibu Kota, Campuran, filter 6 benua + Semua Dunia, jumlah soal 5/10/15/20/30, dan atlas pencarian negara.
- **Mode Permainan Aktif**:
  - **Solo Quiz**: Pilih kategori, kesulitan, jumlah soal (5/10/15/20/30), dan Timer ON/OFF.
  - **Daily HAH?!**: Soal harian deterministik + riwayat harian + streak.
  - **Speed Quiz**: Batas waktu ketat maksimal 8 detik/soal.
  - **Mix Quiz**: Campuran acak lintas seluruh 12 kategori.
  - **Practice Mode**: Latihan santai tanpa tekanan timer.
  - **Survival Mode**: 3 nyawa dengan eskalasi kesulitan.
  - **Mode Jebakan**: Kumpulan soal plot twist dan logika tipuan.
  - **1 VS 1 Duel & Room Party (Online Real-Time)**: Sinkronisasi live via Firestore `onSnapshot` dengan kode ruangan & tautan undangan.
- **Power-Up & Fitur Pemain**: 50/50, Freeze +5d, 2x Poin, Bank Soal & Favorit, riwayat pencegah soal berulang, grafik perkembangan skor, salin hasil sebagai teks, share gambar skor PNG, tutorial awal, halaman Bantuan & Feedback, serta pengaturan musik latar, animasi, dan bahasa.
- **Dashboard Admin Terlindungi**: Statistik + grafik kategori, CRUD soal + duplikat/preview/toggle aktif + impor/ekspor JSON & CSV, kategori, database 195 negara, daftar pemain, pengaturan global & Daily, moderasi skor leaderboard, laporan, pengumuman, pencapaian, log aktivitas (`adminLogs`), dan backup/restore JSON.

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Pengujian unit logika game, integritas 1.064+ soal, dan 195 negara:

```bash
npx --yes tsx --test src/game/*.test.ts
```

Build produksi:

```bash
npm run build
```

## Konfigurasi Firebase & Keamanan

- Aturan keamanan database berada di `firestore.rules` dan sudah mengikuti prinsip *least privilege*, pemisahan PII (`/users/{uid}` vs `/publicProfiles/{uid}`), validasi timestamp server (`request.time`), batas maksimum skor matematis, dan otorisasi admin terverifikasi (`email_verified == true`).
- Harap tinjau dan sesuaikan kembali `firestore.rules` sebelum publikasi skala besar.
- **Catatan Anti-Cheat Skor**: Saat ini batas atas skor divalidasi melalui Firestore Security Rules. Untuk musim kompetitif skala penuh dengan verifikasi skor sepenuhnya di server, tambahkan backend terpercaya (Cloud Functions atau Express API dengan Firebase Admin SDK pada proyek GCP milik sendiri) yang menghitung ulang skor dari log jawaban.
- **Admin Dashboard**: Masuk menggunakan akun Google admin yang terdaftar pada aturan (`fawwaaz946@gmail.com`) atau tambahkan UID admin melalui konsol Firebase pada koleksi `/admins/{uid}`.

## Deployment

### Vercel
File `vercel.json` sudah disiapkan untuk routing SPA dan header keamanan dasar:
```bash
npm run build
npx vercel --prod
```

### Capacitor (Android)
File `capacitor.config.ts` sudah tersedia (`appId: id.hahquiz.app`, `webDir: dist`):
```bash
npm run build
npm install @capacitor/core @capacitor/cli @capacitor/android
npx cap add android
npx cap sync
npx cap open android
```
