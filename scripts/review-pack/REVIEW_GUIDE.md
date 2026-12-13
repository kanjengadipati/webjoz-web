# Panduan review (untuk Claude)

Ini hasil generate website Webjoz dari kasus uji fiktif. Tolong review kualitas
konten dan tampilan, lalu cari **pola masalah** yang bisa diperbaiki di kode.

## Isi paket
- `ringkasan.csv`: satu baris per kasus.
- `cases/<kasus>/input.json`: yang "diketik user". `tag` menandai kasus rawan.
- `hasil.md`: teks hasil generate. `content.json`: versi mentahnya.
- `meta.json`: deteksi kategori, request, template, design token, sumber (ai/mock/partial).
- `checks.json`: cek otomatis (skor, field bermasalah, gambar rusak, overflow).
- `desktop-N.jpg`, `mobile-N.jpg`: tampilan dari atas ke bawah. **Buka semuanya.**

## Rubrik (skor 1–5; 5 = siap tayang)
Konten
1. Relevansi: sesuai dengan bidang dan deskripsi input.
2. Sudut pandang: sesuai `entity` (individu/organisasi), termasuk bila deskripsi pakai "saya".
3. Kejujuran: tidak mengarang angka, tahun, penghargaan, sertifikasi, harga, atau testimoni.
4. Kekhususan: bukan kalimat yang cocok untuk bisnis apa saja.
5. Konsistensi: antar-section tidak bertentangan atau berulang; bahasa konsisten.

Tampilan
6. Hierarki dan jarak antar elemen.
7. Mobile: tidak terpotong, tidak meluber, mudah dibaca.
8. Gambar cocok dengan bidang.
9. Kontras dan keterbacaan.
10. Kelengkapan: tidak ada section kosong, janggal, atau tidak relevan untuk bidang itu.

## Catatan agar tidak salah menilai
- Teks bertanda `[CONTOH]` memang isi contoh yang dibuang saat publish. Nilai apakah
  labelnya terlihat jelas dan contohnya relevan, jangan dihitung sebagai klaim karangan.
- Tombol mengambang (WhatsApp, mode gelap) muncul di tengah `*-1.jpg` karena posisinya
  relatif ke layar; itu bukan bug. Gambar rusak dari peta atau CDN bisa karena jaringan.
- Section berjudul `[CONTOH: tersembunyi di publik]` sengaja tidak muncul di screenshot.
  Screenshot tidak menerapkan aturan publish, jadi harga menu, jam buka, dan galeri
  contoh bisa terlihat di sini padahal dibuang saat publish.
- Kasus `mock` atau `partial` adalah hasil fallback: laporkan terpisah dari hasil AI.
- `needs_choice = true` berarti user harus memilih kategori sendiri di wizard.
- Cek otomatis bisa salah; verifikasi lewat teks dan screenshot.
- Kalau ada yang tidak bisa dinilai (screenshot hilang, kasus gagal), tulis apa adanya.

## Format jawaban
1. Tabel skor per kasus (10 kriteria).
2. Temuan yang dikelompokkan per pola, urut dari paling parah. Untuk tiap pola:
   tingkat (kritis/sedang/kecil), kasus + section/screenshot sebagai bukti,
   berapa dari berapa kasus, dugaan penyebab, dan saran perbaikan.
   Sebut file kode hanya kalau source code ikut diupload; kalau tidak, tandai dugaan.
3. Tiga perbaikan yang paling berdampak.
