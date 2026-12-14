# Discovery: tebalkan-mainan

**Status:** brainstormed 2026-12-14

## Problem

Anak yang memakai Taman Huruf cepat bosan (berhenti setelah 2–3 huruf) dan menolak
bagian menebalkan huruf. Menebalkan hari ini terasa seperti lembar kerja: kanvas
kosong berisi huruf biru muda, dinilai sekali di akhir saat jari diangkat, dan
hasilnya hanya "berhasil" atau "teruskan". Tidak ada umpan balik selama menggores,
tidak ada contoh gerakan, tidak ada imbalan di tengah jalan — jadi satu-satunya
alasan menyelesaikannya adalah kepatuhan, bukan rasa ingin tahu.

Akibatnya latihan menulis — satu-satunya kegiatan di aplikasi yang melatih motorik
dan bentuk huruf — praktis tidak terpakai.

## Users

- **Anak (4–6 tahun), pemain utama.** Belum bisa membaca instruksi panjang. Saat ini
  memakai aplikasi dengan menekan tombol ‹ › dan "Dengarkan" berulang, lalu berhenti
  atau menolak masuk ke mode "Tebalkan".
- **Orang tua (pemilik perangkat), pengamat.** Memutuskan apakah aplikasi layak
  dibuka lagi; tidak punya cara melihat apakah anak benar-benar berlatih menulis.

## Solution direction

Mengubah "Tebalkan" dari penilaian menjadi mainan: huruf contoh menggores sendiri
secara berulang sebagai demonstrasi, titik mulai berdenyut menandai awal gerakan,
kemajuan terlihat langsung sebagai progress bar yang naik tiap bagian huruf yang
tertutup (bukan lompat di akhir), dan setiap ambang 25% memicu pujian singkat.
Penilaian kelulusan tetap memakai cakupan mask yang sudah ada, ditambah syarat satu
goresan menerus agar coretan acak tidak lolos. Tidak ada layar baru, tidak ada aset
audio baru — hanya lapisan umpan balik di atas kanvas yang sudah berjalan.

## Alternatives considered

| Option | Why rejected |
| ------ | ------------ |
| B — sesi 5 pos dengan reward karakter | Menambah layar dan state baru; kebosanan bisa jadi alasan, tapi menolak menebalkan punya sebab yang lebih spesifik dan lebih murah diperbaiki dulu |
| A + B sekaligus | Dua perubahan besar sekaligus menyulitkan menilai mana yang bekerja |
| C — mode putar sendiri (idle auto-next) | Menjawab bosan dengan menjadikan anak penonton pasif; bertentangan dengan tujuan belajar |
| D — ganti audio kopian dengan TTS + PWA offline | Bukan masalah engagement; ini utang lisensi yang harus diselesaikan sebelum publikasi luas, bukan sekarang |
| E — do nothing | Ada anak nyata yang memakai dan berhenti; membiarkan berarti latihan menulis tetap tidak terpakai |

## Success measures

- Sesi rata-rata ≥ 5 huruf per kunjungan tanpa diminta orang tua (hari ini 2–3).
- ≥ 60% percobaan menebalkan mencapai progress penuh, diukur dari kejadian
  `trace_start` → `trace_complete`.
- Anak masuk mode "Tebalkan" sendiri (bukan dibuka orang tua) pada ≥ setengah sesi.
- Tidak ada regresi: mode jelajah, tebak huruf, dan gambar mana tetap jalan.

## Open questions

- Ambang "satu goresan menerus": berapa toleransi putus-sambung sebelum dianggap
  gagal, mengingat anak 4 tahun sering mengangkat jari?
- Pujian 25% memakai klip yang sudah ada (`good`, `star`, `cheer`) atau perlu rekaman
  baru? Keputusan aset, bukan keputusan produk.
- Apakah demo "tangan hantu" cukup digambar dari mask huruf, atau perlu penanda arah
  goresan (butuh data jalur per huruf — 26 huruf × 1–3 goresan)?
- Apakah huruf kecil (`toggleCase`) memakai aturan kelulusan yang sama?

## Domain notes

- **progress bar live** — kemajuan cakupan yang diperbarui saat jari bergerak.
- **goresan menerus** — satu gerakan tanpa mengangkat jari; calon istilah untuk
  GLOSSARY.md.
- **tangan hantu** — animasi contoh yang menggores huruf sendiri; nama kerja, bisa
  berubah saat desain.
