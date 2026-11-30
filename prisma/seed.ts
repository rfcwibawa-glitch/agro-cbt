import { PrismaClient, QuestionType, Role } from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Memulai proses pengisian data awal (seeding)...");

  const passwordHash = await bcrypt.hash("password123", 10);

  // 1. Admin / Dosen
  const dosen = await prisma.user.upsert({
    where: { email: "dosen@kampus.ac.id" },
    update: {
      nama: "Dr. Budi Santoso, M.Kom",
      nidn: "0015088201",
      passwordHash,
      prodi: "Teknik Informatika",
      role: Role.ADMIN_DOSEN,
    },
    create: {
      nama: "Dr. Budi Santoso, M.Kom",
      email: "dosen@kampus.ac.id",
      nidn: "0015088201",
      passwordHash,
      prodi: "Teknik Informatika",
      role: Role.ADMIN_DOSEN,
    },
  });

  // 2. Mahasiswa
  const mahasiswaList = [
    {
      nama: "Andi Pratama",
      nim: "210101001",
      prodi: "Teknik Informatika",
    },
    {
      nama: "Siti Rahmawati",
      nim: "210101002",
      prodi: "Teknik Informatika",
    },
    {
      nama: "Reza Mahendra",
      nim: "210101003",
      prodi: "Sistem Informasi",
    },
  ];

  for (const mhs of mahasiswaList) {
    await prisma.user.upsert({
      where: { nim: mhs.nim },
      update: {
        nama: mhs.nama,
        prodi: mhs.prodi,
        passwordHash,
        role: Role.MAHASISWA,
      },
      create: {
        nama: mhs.nama,
        nim: mhs.nim,
        prodi: mhs.prodi,
        passwordHash,
        role: Role.MAHASISWA,
      },
    });
  }

  // Hapus ujian seed lama jika dijalankan ulang agar tidak duplikat
  await prisma.exam.deleteMany({
    where: {
      kodeMk: { in: ["IF401", "IF402"] },
    },
  });

  const now = new Date();
  const satuJamLalu = new Date(now.getTime() - 60 * 60 * 1000);
  const enamJamLagi = new Date(now.getTime() + 6 * 60 * 60 * 1000);
  const besokMulai = new Date(now.getTime() + 24 * 60 * 60 * 1000);
  const besokSelesai = new Date(now.getTime() + 26 * 60 * 60 * 1000);

  // 3. Ujian 1: Pemrograman Web Lanjut (Aktif Sekarang)
  await prisma.exam.create({
    data: {
      mataKuliah: "Pemrograman Web Lanjut",
      kodeMk: "IF401",
      deskripsi:
        "Ujian Akhir Semester Gasal Mata Kuliah Pemrograman Web Lanjut. Kerjakan seluruh soal pilihan ganda dan esai secara mandiri serta jujur.",
      durasiMenit: 90,
      waktuMulai: satuJamLalu,
      waktuSelesai: enamJamLagi,
      token: "UAS2026",
      acakSoal: false,
      acakOpsi: false,
      tampilkanNilai: true,
      aktif: true,
      createdById: dosen.id,
      questions: {
        create: [
          {
            urutan: 1,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Pada arsitektur Next.js App Router, komponen yang secara bawaan dirender di sisi server tanpa mengirimkan kode JavaScript komponen ke browser disebut...",
            opsi: [
              { key: "A", text: "Client Component" },
              { key: "B", text: "React Server Component (RSC)" },
              { key: "C", text: "Higher-Order Component" },
              { key: "D", text: "Static Middleware Component" },
              { key: "E", text: "Browser Hydration Wrapper" },
            ],
            kunciJawaban: "B",
            bobot: 6,
          },
          {
            urutan: 2,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Metode HTTP manakah yang paling tepat digunakan pada RESTful API untuk memperbarui sebagian atribut dari suatu sumber daya (resource) yang sudah ada?",
            opsi: [
              { key: "A", text: "GET" },
              { key: "B", text: "POST" },
              { key: "C", text: "PATCH" },
              { key: "D", text: "DELETE" },
              { key: "E", text: "OPTIONS" },
            ],
            kunciJawaban: "C",
            bobot: 6,
          },
          {
            urutan: 3,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Apa tujuan utama penggunaan cookie dengan atribut HttpOnly pada mekanisme autentikasi berbasis sesi atau JWT?",
            opsi: [
              { key: "A", text: "Mempercepat proses rendering CSS di browser" },
              {
                key: "B",
                text: "Mencegah skrip JavaScript sisi klien (seperti serangan XSS) membaca isi cookie",
              },
              { key: "C", text: "Mengizinkan cookie diakses lintas domain tanpa CORS" },
              { key: "D", text: "Mengompresi payload JSON agar ukuran respons lebih kecil" },
              { key: "E", text: "Menyimpan data berukuran lebih dari 50 MB di browser" },
            ],
            kunciJawaban: "B",
            bobot: 6,
          },
          {
            urutan: 4,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Dalam Prisma ORM, perintah CLI manakah yang berfungsi untuk menghasilkan (generate) Prisma Client sesuai definisi model pada berkas schema.prisma?",
            opsi: [
              { key: "A", text: "npx prisma init" },
              { key: "B", text: "npx prisma studio" },
              { key: "C", text: "npx prisma generate" },
              { key: "D", text: "npx prisma format" },
              { key: "E", text: "npx prisma validate" },
            ],
            kunciJawaban: "C",
            bobot: 6,
          },
          {
            urutan: 5,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Kode status HTTP manakah yang seharusnya dikembalikan oleh server API ketika pengguna sudah terautentikasi, namun tidak memiliki hak akses (otorisasi) terhadap suatu endpoint?",
            opsi: [
              { key: "A", text: "400 Bad Request" },
              { key: "B", text: "401 Unauthorized" },
              { key: "C", text: "403 Forbidden" },
              { key: "D", text: "404 Not Found" },
              { key: "E", text: "409 Conflict" },
            ],
            kunciJawaban: "C",
            bobot: 6,
          },
          {
            urutan: 6,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Mengapa pola singleton (globalThis) diterapkan pada inisialisasi PrismaClient di lingkungan pengembangan Next.js maupun serverless?",
            opsi: [
              {
                key: "A",
                text: "Untuk menghindari kebocoran dan kelelahan koneksi (connection exhaustion) akibat pembuatan instance berulang saat hot-reload",
              },
              { key: "B", text: "Untuk menonaktifkan transaksi basis data secara otomatis" },
              { key: "C", text: "Agar kueri SQL dapat berjalan langsung di sisi browser" },
              { key: "D", text: "Untuk menggantikan fungsi indeks pada tabel PostgreSQL" },
              { key: "E", text: "Agar Prisma tidak memerlukan variabel lingkungan DATABASE_URL" },
            ],
            kunciJawaban: "A",
            bobot: 6,
          },
          {
            urutan: 7,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Pada React, hook manakah yang digunakan untuk menjalankan efek samping seperti berlangganan event browser (misalnya visibilitychange) sekaligus membersihkan listener saat komponen dilepas?",
            opsi: [
              { key: "A", text: "useMemo" },
              { key: "B", text: "useReducer" },
              { key: "C", text: "useEffect" },
              { key: "D", text: "useId" },
              { key: "E", text: "useTransition" },
            ],
            kunciJawaban: "C",
            bobot: 6,
          },
          {
            urutan: 8,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Dalam perancangan basis data relasional PostgreSQL, batasan (constraint) @@unique([attemptId, questionId]) pada tabel Answer bertujuan untuk...",
            opsi: [
              { key: "A", text: "Menghapus jawaban lama secara permanen setiap detik" },
              {
                key: "B",
                text: "Menjamin setiap mahasiswa hanya memiliki maksimal satu baris jawaban per soal dalam satu sesi ujian",
              },
              { key: "C", text: "Mengurutkan soal secara acak ketika ujian dimulai" },
              { key: "D", text: "Mengenkripsi teks jawaban esai dengan algoritma SHA-256" },
              { key: "E", text: "Membatasi panjang jawaban esai maksimal 255 karakter" },
            ],
            kunciJawaban: "B",
            bobot: 6,
          },
          {
            urutan: 9,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Teknik rendering manakah yang merender halaman secara dinamis pada saat setiap permintaan (request) masuk ke server sehingga data selalu mutakhir?",
            opsi: [
              { key: "A", text: "Static Site Generation (SSG)" },
              { key: "B", text: "Client-Side Only Rendering (CSR) tanpa API" },
              { key: "C", text: "Server-Side Rendering (SSR)" },
              { key: "D", text: "Pre-compiled Asset Bundling" },
              { key: "E", text: "Offline Service Worker Caching" },
            ],
            kunciJawaban: "C",
            bobot: 6,
          },
          {
            urutan: 10,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Dalam penerapan hashing kata sandi menggunakan algoritma bcrypt, fungsi parameter salt rounds (cost factor) adalah...",
            opsi: [
              {
                key: "A",
                text: "Mengatur tingkat kompleksitas komputasi agar hash lebih tahan terhadap serangan brute-force",
              },
              { key: "B", text: "Menyimpan kata sandi asli dalam format base64 agar mudah didekode" },
              { key: "C", text: "Menentukan masa berlaku token JWT dalam satuan detik" },
              { key: "D", text: "Mengirimkan kata sandi melalui header HTTP tanpa enkripsi" },
              { key: "E", text: "Membatasi jumlah pengguna yang dapat mendaftar di database" },
            ],
            kunciJawaban: "A",
            bobot: 6,
          },
          {
            urutan: 11,
            tipe: QuestionType.ESAI,
            pertanyaan:
              "Jelaskan perbedaan mendasar antara Server Components dan Client Components pada Next.js App Router, serta berikan masing-masing dua contoh kasus penggunaan yang tepat dalam aplikasi Computer-Based Test (CBT)!",
            bobot: 20,
          },
          {
            urutan: 12,
            tipe: QuestionType.ESAI,
            pertanyaan:
              "Mengapa perhitungan sisa waktu ujian (timer) pada aplikasi CBT yang aman sebaiknya tetap divalidasi berdasarkan waktu mulai di server (mulaiPada + durasiMenit), bukan hanya mengandalkan penghitung waktu di browser klien? Jelaskan pula bagaimana mekanisme auto-save membantu menjaga keandalan ujian!",
            bobot: 20,
          },
        ],
      },
    },
  });

  // 4. Ujian 2: Basis Data Terdistribusi (Terjadwal Besok)
  await prisma.exam.create({
    data: {
      mataKuliah: "Basis Data Terdistribusi",
      kodeMk: "IF402",
      deskripsi:
        "Ujian Akhir Semester Mata Kuliah Basis Data Terdistribusi. Nilai akan diumumkan setelah proses evaluasi selesai.",
      durasiMenit: 90,
      waktuMulai: besokMulai,
      waktuSelesai: besokSelesai,
      token: "BDT2026",
      acakSoal: true,
      acakOpsi: true,
      tampilkanNilai: false,
      aktif: true,
      createdById: dosen.id,
      questions: {
        create: [
          {
            urutan: 1,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Menurut Teorema CAP (Brewer's Theorem), ketika terjadi partisi jaringan (Partition Tolerance) pada sistem terdistribusi, dua sifat yang harus dipilih salah satunya adalah...",
            opsi: [
              { key: "A", text: "Consistency dan Availability" },
              { key: "B", text: "Concurrency dan Atomicity" },
              { key: "C", text: "Durability dan Isolation" },
              { key: "D", text: "Replication dan Sharding" },
              { key: "E", text: "Latency dan Throughput" },
            ],
            kunciJawaban: "A",
            bobot: 20,
          },
          {
            urutan: 2,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Teknik pemecahan tabel secara horizontal ke beberapa node basis data berdasarkan nilai kunci partisi tertentu disebut...",
            opsi: [
              { key: "A", text: "Normalisasi" },
              { key: "B", text: "Denormalisasi" },
              { key: "C", text: "Sharding" },
              { key: "D", text: "Indexing" },
              { key: "E", text: "View Materialization" },
            ],
            kunciJawaban: "C",
            bobot: 20,
          },
          {
            urutan: 3,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Protokol Two-Phase Commit (2PC) pada transaksi terdistribusi terdiri atas dua fase utama, yaitu...",
            opsi: [
              { key: "A", text: "Lock Phase dan Release Phase" },
              { key: "B", text: "Prepare (Voting) Phase dan Commit/Abort Phase" },
              { key: "C", text: "Read Phase dan Write-Ahead Phase" },
              { key: "D", text: "Replication Phase dan Failover Phase" },
              { key: "E", text: "Handshake Phase dan Sync Phase" },
            ],
            kunciJawaban: "B",
            bobot: 20,
          },
          {
            urutan: 4,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Keunggulan utama dari replikasi asinkron (asynchronous replication) dibandingkan replikasi sinkron adalah...",
            opsi: [
              { key: "A", text: "Menjamin nol kehilangan data saat node utama mati mendadak" },
              { key: "B", text: "Latensi operasi tulis (write) di node utama jauh lebih rendah" },
              { key: "C", text: "Seluruh replika selalu memiliki data identik pada milidetik yang sama" },
              { key: "D", text: "Tidak memerlukan log transaksi sama sekali" },
              { key: "E", text: "Menghilangkan kebutuhan mekanisme resolusi konflik" },
            ],
            kunciJawaban: "B",
            bobot: 20,
          },
          {
            urutan: 5,
            tipe: QuestionType.PILIHAN_GANDA,
            pertanyaan:
              "Model konsistensi yang menjamin bahwa jika tidak ada pembaruan baru dilakukan pada suatu item data, seluruh replika pada akhirnya akan memiliki nilai yang sama disebut...",
            opsi: [
              { key: "A", text: "Strict Consistency" },
              { key: "B", text: "Linearizability" },
              { key: "C", text: "Eventual Consistency" },
              { key: "D", text: "Serializability" },
              { key: "E", text: "Pessimistic Locking" },
            ],
            kunciJawaban: "C",
            bobot: 20,
          },
        ],
      },
    },
  });

  console.log("Seeding selesai! Data Dosen, Mahasiswa, dan Ujian UAS berhasil dibuat.");
}

main()
  .catch((e) => {
    console.error("Gagal melakukan seeding:", e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
