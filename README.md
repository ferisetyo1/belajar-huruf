# Taman Huruf

Game belajar huruf A–Z untuk anak, mirip [kebun-huruf](https://yuksinau.web.id/kebun-huruf): pilih satu teman
(Bimo / Lala), lalu jelajahi huruf besar–kecil, gambar, dan tiga permainan.

Responsif: satu kolom di ponsel, dua kolom di desktop, tanpa scroll di layar desktop.

**Pembuat:** [Feri Setyo Efendi](https://portofolioku-feri.vercel.app/)
**Dukung:** [Traktir kopi di Teer](https://teer.id/ferisetyoe)

## Jalankan

```bash
npm start        # http://localhost:4173
```

Audio diambil lewat `fetch`, jadi harus lewat server (buka `index.html` langsung akan mematikan suara).

## Isi permainan

- **Jelajah huruf** — Aa, gambar, kata, tombol ‹ › dan Dengarkan. Tombol `A–Z` membuka 26 huruf.
- **Tebak huruf** — dengar, lalu pilih huruf yang benar.
- **Gambar mana?** — pilih gambar untuk huruf yang disebut.
- **Tebalkan** — tebalkan huruf di kanvas (bisa huruf besar/kecil), dinilai dari cakupan coretan.
- **Bintang** — 1 bintang tiap 5 huruf baru dan tiap permainan selesai; progres huruf + teman disimpan di `localStorage`.
- **Ganti teman** — tombol avatar di kanan atas membuka pilihan Bimo/Lala kapan saja.
- **Posisi huruf** — pill `7 / 26` di kartu huruf.
- **Musik latar** — "Playtime Bounce" (`assets/audio/bgm/playtime-bounce.mp3`) diputar berulang lewat `#bgm`; otomatis mengecil saat suara huruf berbunyi, berhenti saat tab disembunyikan, dan tombol note di topbar mematikan/menyalakan.
- **Splash & ikon** — splash menampilkan Bimo & Lala melompat + bar loading berjalan, muncul sekali per sesi (maks. ~1,3 detik, untuk huruf/font siap); ikon `icon.svg` + PNG 192/512 dan `manifest.webmanifest` membuat game bisa dipasang ke home screen dengan ikon sendiri.
- **Animasi** — karakter memakai pose sprite (diam, sapa, loncat, sorak, bicara, kaget) yang berganti dengan crossfade 0,32 detik: bicara saat suara berbunyi, sorak saat jawaban benar, kaget saat salah, dan aksi acak tiap ~7 detik. Kartu teman berganti pose saat disentuh. Semua dimatikan pada `prefers-reduced-motion`.
- Keyboard: `←` `→` pindah huruf, `A–Z` lompat ke huruf, `Esc` tutup permainan.
- Menghormati `prefers-reduced-motion`.

## Berkas

| Berkas | Isi |
| --- | --- |
| `index.html` | struktur + sprite ikon SVG |
| `styles.css` | tema, layout responsif, komponen, animasi |
| `game.js` | state, audio (WebAudio), pose karakter, permainan, tracing |
| `assets/sprites/{bimo,lala}-*.png` | pose transparan hasil potong spritesheet 6×6: `idle`, `wave`, `cheer`, `jump`, `talk`, `uh`, `head` (avatar) |
| `assets/audio/{bimo,lala}/*.mp3` | 91 klip per suara: nama huruf (`l0`), bunyi huruf (`s0`), kata (`w0`), pujian |
| `assets/audio/bgm/playtime-bounce.mp3` | musik latar (loop, mengecil saat suara berbunyi) |
| `design/taman-huruf.fig` | desain di FigCraft (frame desktop 1280 & mobile 390) |
| `icon.svg`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png`, `manifest.webmanifest` | ikon aplikasi + manifest PWA (splash saat dibuka dari home screen) |
| `flyer.html` + `design/flyer-taman-huruf.png` | flyer portofolio 1080×1350 (ekspor 2160×2700) |
| `serve.js` | server statis tanpa dependensi |

## Catatan

- **Suara dikopi** dari kebun-huruf sesuai permintaan; cek ulang lisensinya sebelum dipublikasikan.
- Karakter memakai spritesheet 6×6 yang kamu berikan, dipotong `_sprites.js` (flood-fill latar putih, buang serpihan sel tetangga, satu kotak potong per karakter agar skala antar-pose konsisten). Gambar benda memakai emoji sistem.
- Desain belum masuk ke Figma: impor `design/taman-huruf.fig` lalu pindahkan kedua frame ke file Figma proyek.
