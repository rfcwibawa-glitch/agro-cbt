# Panduan Deployment Produksi (Vercel + PostgreSQL)

Dokumen ini berisi panduan langkah demi langkah untuk menyiapkan, men-deploy, dan mengelola aplikasi **Portal Ujian Akhir Semester (UAS) - CBT** pada layanan **Vercel** dan database cloud **PostgreSQL** (Prisma Postgres / Neon / Supabase).

---

## 1. Prasyarat
Pastikan Anda sudah memiliki:
- Akun **GitHub**
- Akun **Vercel** ([vercel.com](https://vercel.com))
- Database **PostgreSQL Cloud** aktif (misalnya Prisma Postgres, Neon, atau Supabase) beserta connection string `DATABASE_URL`.
- Node.js versi **20.9+** terpasang di komputer lokal.

---

## 2. Mengunggah Proyek ke GitHub

1. Pastikan file `.env` **tidak ikut terunggah** ke repositori (sudah diatur di `.gitignore`, sedangkan `.env.example` tetap aman untuk di-commit).
2. Inisialisasi repositori Git dan unggah ke GitHub:
   ```bash
   git init
   git add .
   git commit -m "Inisialisasi Portal UAS CBT Universitas"
   git branch -M main
   git remote add origin https://github.com/USERNAME_ANDA/agro-cbt.git
   git push -u origin main
   ```

---

## 3. Menghubungkan Proyek & Deploy ke Vercel

1. Masuk ke dasbor **Vercel**, klik **Add New...** → **Project**.
2. Pilih repositori GitHub `agro-cbt` yang baru Anda unggah, lalu klik **Import**.
3. Pada bagian **Build & Output Settings**, biarkan pengaturan bawaan Next.js. Skrip build di `package.json` sudah dikonfigurasi menjadi:
   ```json
   "build": "prisma generate && next build"
   ```
   sehingga Prisma Client otomatis dibentuk sebelum Next.js membangun aplikasi.
4. Buka bagian **Environment Variables**, lalu tambahkan dua variabel berikut:
   - **`DATABASE_URL`**: tempelkan connection string PostgreSQL cloud Anda (contoh: `postgres://USER:PASS@HOST:5432/postgres?sslmode=require`).
   - **`JWT_SECRET`**: isi dengan string acak yang panjang dan aman (minimal 32 karakter, misalnya hasil generator `openssl rand -hex 32`).
5. Klik tombol **Deploy** dan tunggu hingga proses build selesai dan status berubah menjadi **Ready**.

---

## 4. Sinkronisasi Skema & Pengisian Data Awal (Seeding) Database Produksi

Jika Anda menggunakan database PostgreSQL baru untuk lingkungan produksi, jalankan perintah berikut dari komputer lokal (pastikan `.env` mengarah ke `DATABASE_URL` produksi yang sama dengan Vercel):

1. Sinkronkan tabel skema Prisma ke PostgreSQL:
   ```bash
   npx prisma db push
   ```
2. Isi data awal akun Dosen/Admin, Mahasiswa, dan contoh soal UAS (dalam Bahasa Indonesia):
   ```bash
   npx prisma db seed
   ```

---

## 5. Mengelola & Memantau Database Langsung (`Prisma Studio`)

Anda dapat melihat, memeriksa, dan menyunting data peserta, soal, maupun log pelanggaran secara visual langsung ke database cloud menggunakan **Prisma Studio**:

```bash
npx prisma studio
```

Perintah di atas akan membuka antarmuka web lokal (biasanya di `http://localhost:5555`) yang terhubung langsung ke PostgreSQL cloud Anda sesuai isi `.env`.

---

## 6. Akun Bawaan Setelah Seeding

| Peran | Identitas Login | Kata Sandi |
| --- | --- | --- |
| **Dosen / Admin** | `dosen@kampus.ac.id` atau NIDN `0015088201` | `password123` |
| **Mahasiswa 1** | NIM `210101001` (Andi Pratama) | `password123` |
| **Mahasiswa 2** | NIM `210101002` (Siti Rahmawati) | `password123` |
| **Mahasiswa 3** | NIM `210101003` (Reza Mahendra) | `password123` |

- **Token Ujian Aktif (Pemrograman Web Lanjut):** `UAS2026`
- **Token Ujian Terjadwal (Basis Data Terdistribusi):** `BDT2026`

> **Penting:** Segera ubah kata sandi bawaan dan `JWT_SECRET` sebelum aplikasi digunakan untuk ujian resmi di lingkungan kampus.
