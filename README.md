# BEAST-SISTEM-PROJECT

Demo web untuk membuat penawaran produksi dan checklist alat. Penawaran menghasilkan PDF dua halaman dengan total di bagian akhir. Kalkulator harga dan katalog alat menggunakan data contoh.

## Menjalankan demo

Dari folder repo, jalankan:

\`\`\`sh
python3 -m http.server 8000 --directory dist
\`\`\`

Buka http://localhost:8000. Di menu penawaran, pilih **Isi contoh**, lalu **Buat draf penawaran**. Isi total atau gunakan kalkulator untuk mencoba rentang harga, lalu klik **Unduh PDF**.

Menu **Checklist alat** bisa menghasilkan PDF dari pilihan alat dan jumlah yang kamu isi. Draf disimpan sementara selama tab browser terbuka.
