# BEAST-SISTEM-PROJECT

Demo web untuk membuat penawaran produksi dan checklist alat. Penawaran menghasilkan PDF dua halaman dengan total di bagian akhir. Kalkulator harga dan katalog alat menggunakan data contoh.

## Menjalankan demo

Dari folder repo, jalankan:

\`\`\`sh
python3 -m http.server 8000 --directory dist
\`\`\`

Buka http://localhost:8000. Di menu penawaran, pilih **Isi contoh**, lalu **Buat draf penawaran**. Isi total atau gunakan kalkulator untuk mencoba rentang harga, lalu klik **Unduh PDF**.

Menu **Checklist alat** bisa menghasilkan PDF dari pilihan alat dan jumlah yang kamu isi. Draf disimpan sementara selama tab browser terbuka.

## Web publik di Netlify

Hubungkan repo ini pada cabang `main`. Konfigurasi `netlify.toml` menjalankan `sh scripts/build-public.sh` untuk membuat folder publikasi `site`. Beranda memuat layanan dan kontak studio. Form permintaan ada di `/brief-klien.html` dan checklist untuk kru di `/checklist-alat.html`. Checklist memakai katalog contoh dan menyimpan pilihan per tab. Editor, kalkulator, dan PDF penawaran hanya ada dalam demo terpisah di `dist`. Untuk deploy manual, jalankan skrip di atas dan unggah folder `site`.

Aktifkan **Forms → Enable form detection** pada proyek Netlify, lalu deploy ulang apabila pengaturan baru diaktifkan sesudah deploy awal. Pastikan formulir **brief-produksi** muncul di dashboard. Kirim satu brief contoh dari alamat live dan cocokkan isinya di **Forms → brief-produksi** sebelum membagikan tautan. Hak melihat kiriman mengikuti akses tim Netlify ke proyek tersebut.

Alur ini menyimpan kiriman di Netlify Forms. Koneksi ke Neon dan undangan kru berbasis proyek merupakan tahap pengembangan berikutnya.
