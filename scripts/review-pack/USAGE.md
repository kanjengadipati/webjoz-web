# Review Pack

Generate kasus uji → screenshot → ZIP untuk direview di Claude. Dijalankan manual
dari laptop; tidak menjadi bagian aplikasi.

## Persiapan (sekali)
Butuh Node 22.6+ (disarankan 22 LTS terbaru).

    npm install
    npx playwright install chromium

## Jalankan
Nyalakan API (`webjoz-api`, AI provider aktif) dan web (`npm run dev`), lalu:

    npm run review:pack -- --batch 1      # juga: 2, 3, all
    npm run review:pack -- --only resto,saas

Default: API `http://localhost:8080`, web `http://localhost:3000`.
Ubah lewat env `API_URL` dan `WEB_URL`.

Hasil: `review-packs/review-pack-<tanggal>-batch1.zip`. Upload ZIP itu ke Claude dengan pesan:
"Baca README.md di dalam ZIP, lalu review sesuai panduannya."
Sertakan ZIP source code kalau mau dugaan penyebabnya spesifik.

## Opsi
- `--run <nama>`: lanjutkan run sebelumnya (hasil generate diambil dari cache); sertakan `--batch`/`--only` yang sama.
- `--fresh`: generate ulang.
- `--mock`: review hasil mockengine tanpa token AI. Script menjalankan API sementara
  (`go run ./cmd/api` dengan `AI_PROVIDER=mock`) di port acak, satu instance per kasus
  supaya rate limit 10/jam tidak pernah tercapai, lalu mematikannya lagi. API yang
  sedang jalan di `API_URL` (default :8080) tidak dipakai. Butuh source API lokal + Go.
  Nama run default `<tanggal>-mock`; log API ada di `review-packs/.cache/<run>/mock-api.log`.
  Klasifikasi kategori juga memakai mockengine, jadi jangan menilai akurasi deteksi
  kategori dari run mock — generasi tetap memakai `industry_id` di `cases.json`.
- Setelah memperbaiki prompt atau logika API, pakai `--fresh`.
  Setelah memperbaiki tampilan saja, cukup `--run <nama>` (plus `--batch` yang sama): screenshot baru, tanpa token.

## Perlu diketahui
- Endpoint preview publik dibatasi 10 generate/jam/IP. Untuk `--batch all`, restart API
  lokal di antara batch (limiter in-memory) atau tunggu, lalu pakai `--run`. Dengan
  `--mock` limit ini otomatis terhindar karena API dijalankan ulang per kasus.
- Jangan jalankan ke produksi: log generate dan daftar industri custom akan terisi data uji.
- Yang dipakai endpoint non-stream; wizard memakai versi stream, jadi masalah khusus
  streaming tidak tertangkap. Alur wizard (klik-klik) juga tidak diuji.
- Kasus ada di `cases.json`; tambahkan bug yang pernah ditemukan supaya tidak terulang.
