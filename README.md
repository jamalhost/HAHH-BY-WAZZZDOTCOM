# HAH?! — Indonesian Gen Z Quiz Game

**THINK. GUESS. WHAT?!**  
Game kuis kasual berbahasa Indonesia yang lucu, absurd, cepat, dan kompetitif untuk Gen Z.

## Fitur Utama

- **216 Soal Orisinal Indonesia** di 8 kategori: Logika, Absurd, Budaya +62, Kultur Internet, Observasi, Refleks, Pengetahuan Umum, dan Tebak Kata.
- **Mode Permainan Aktif (Offline & Online)**:
  - **Solo Mode**: 10 soal acak tanpa pengulangan dengan progres kesulitan bertahap + filter kategori & kesulitan.
  - **Daily HAH?!**: 7 soal harian deterministik yang sama bagi semua pemain pada hari tersebut + streak harian.
  - **Survival Mode**: 3 nyawa dengan eskalasi kesulitan.
  - **Mode Jebakan**: Kumpulan soal plot twist dan logika tipuan.
- **Mode Multiplayer (Segera Hadir)**: Kartu **1 VS 1 Duel** dan **Room Party** ditampilkan secara jujur sebagai belum aktif karena membutuhkan server real-time (WebSocket) khusus dan tidak berjalan secara offline.
- **Sistem Skor & Progres**:
  - Jawaban benar: `+100` poin.
  - Bonus kecepatan: hingga `+50` poin.
  - Bonus combo: `+50` poin di combo ke-3, `+100` poin setiap kelipatan 5.
  - XP, Level, Pencapaian (Achievements), Riwayat Permainan, dan High Score Lokal.
- **Share Skor sebagai Gambar**: Generator kartu skor PNG native Canvas2D yang siap diunduh atau dibagikan.
- **PWA & Dukungan Offline**: Manifest web, service worker (`vite-plugin-pwa`), bank soal lokal, skor lokal, tombol pasang in-app, dan antrean sinkronisasi saat koneksi kembali.
- **Firebase Auth & Cloud Firestore**: Mode Tamu tanpa login wajib, login Google untuk profil global, papan peringkat global, daftar teman (kode 6 karakter), laporan soal, dan **Dashboard Admin** terlindungi.
- **Tema Terang & Gelap** dengan kontrol efek suara (Web Audio API).

## Menjalankan Secara Lokal

```bash
npm install
npm run dev
```

Pengujian unit logika game & integritas 216 soal:

```bash
npx --yes tsx --test src/game/engine.test.ts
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
