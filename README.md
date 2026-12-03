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

Hubungkan repo ini pada cabang `main`. Konfigurasi `netlify.toml` menjalankan `sh scripts/build-public.sh` untuk membuat folder publikasi `site`. Beranda memuat layanan dan kontak studio. Form permintaan ada di `/brief-klien.html` dan checklist untuk kru di `/checklist-alat.html`. Checklist memakai katalog contoh dan menyimpan pilihan per tab. Editor, kalkulator, dan PDF penawaran hanya ada dalam demo terpisah di `dist`.

Form mengirim ke fungsi Netlify di `/api/brief`. Kiriman disimpan sebagai JSON privat pada store Netlify Blobs **brief-produksi**. Nomor brief pada layar konfirmasi sama dengan nama file JSON. Di dashboard proyek buka **Blobs → brief-produksi**. Situs publik hanya dapat membuat kiriman. Koneksi Neon dan login kru per proyek adalah tahap berikutnya. Deployment melalui Git mencakup fungsi dan aset web.
