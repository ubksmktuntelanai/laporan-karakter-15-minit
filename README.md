# Sistem Pelaporan Harian – Program Pembentukan Karakter (15 Minit)

## Kandungan
- `index.html` – borang guru mesra telefon.
- `penyelaras.html` – halaman khas dashboard penyelaras.
- `app.js`, `style.css` – fungsi dan reka bentuk.
- `config.js` – tetapan sambungan Supabase.
- `supabase.sql` – jadual, storan gambar dan polisi akses.

## 1. Sediakan Supabase
1. Cipta projek baharu di https://supabase.com.
2. Buka SQL Editor dan jalankan keseluruhan kandungan `supabase.sql`.
3. Buka Project Settings > API. Salin Project URL dan anon/public key.
4. Masukkan kedua-duanya dalam `config.js`.
5. Dalam Authentication, matikan public sign-ups.
6. Cipta akaun penyelaras sahaja melalui Authentication > Users > Add user. Simpan e-mel dan kata laluan dengan selamat.

**Penting:** `config.js` hanya boleh mengandungi anon/public key. Jangan masukkan `service_role` key.

## 2. Terbitkan ke GitHub Pages
1. Cipta repository GitHub baharu, contohnya `laporan-karakter-15-minit`.
2. Muat naik semua fail dalam folder ini ke root repository.
3. Buka Settings > Pages.
4. Pilih Deploy from a branch, branch `main`, folder `/root`, kemudian Save.
5. Tunggu sehingga GitHub Pages memberikan URL.
6. Pautan guru ialah URL utama (`index.html`).
7. Pautan khas penyelaras ialah URL yang sama diikuti `penyelaras.html`.

## 3. Cara penggunaan
- Guru buka pautan utama melalui telefon, isi semua medan dan hantar.
- Gambar JPG/PNG sehingga empat keping, maksimum 5 MB setiap satu.
- Penyelaras buka pautan `penyelaras.html`, log masuk, pilih tarikh.
- Dashboard memaparkan status setiap tujuh kelas.
- Tekan “Lihat laporan”, kemudian “Cetak / Simpan PDF”.

## 4. Keselamatan dan had versi awal
Halaman `penyelaras.html` ialah pautan berasingan, tetapi pautan khas sahaja bukan kawalan keselamatan. Akses data dan gambar dilindungi oleh Supabase Authentication + Row Level Security; akaun penyelaras diperlukan untuk membaca laporan. Pastikan pendaftaran awam dimatikan dan hanya akaun penyelaras yang dibenarkan wujud dalam projek ini.

Versi ini menganggap satu laporan bagi setiap kelas pada satu tarikh untuk paparan status penghantaran. Jika kelas perlu menghantar lebih daripada satu laporan pada hari yang sama, dashboard status tetap menunjukkan “sudah hantar” dan senarai laporan akan memaparkan semua rekod.
