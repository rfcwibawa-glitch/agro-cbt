import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function generateExamToken(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const now = new Date();

  const [exams, totalMahasiswa, completedAttempts] = await Promise.all([
    prisma.exam.findMany({
      orderBy: { waktuMulai: "desc" },
      include: {
        _count: {
          select: { questions: true, attempts: true },
        },
        attempts: {
          select: { status: true },
        },
      },
    }),
    prisma.user.count({ where: { role: "MAHASISWA" } }),
    prisma.examAttempt.findMany({
      where: { status: "SELESAI", totalNilai: { not: null } },
      select: { totalNilai: true },
    }),
  ]);

  const ujianAktif = exams.filter(
    (e) => e.aktif && now >= e.waktuMulai && now <= e.waktuSelesai
  ).length;

  const rataRataNilai =
    completedAttempts.length > 0
      ? Math.round(
          (completedAttempts.reduce((acc, a) => acc + (a.totalNilai ?? 0), 0) /
            completedAttempts.length) *
            100
        ) / 100
      : 0;

  return NextResponse.json({
    stats: {
      totalMahasiswa,
      totalMataKuliah: exams.length,
      ujianAktif,
      rataRataNilai,
    },
    exams: exams.map((e) => ({
      id: e.id,
      mataKuliah: e.mataKuliah,
      kodeMk: e.kodeMk,
      deskripsi: e.deskripsi,
      durasiMenit: e.durasiMenit,
      waktuMulai: e.waktuMulai,
      waktuSelesai: e.waktuSelesai,
      token: e.token,
      acakSoal: e.acakSoal,
      acakOpsi: e.acakOpsi,
      tampilkanNilai: e.tampilkanNilai,
      aktif: e.aktif,
      jumlahSoal: e._count.questions,
      jumlahPeserta: e._count.attempts,
      sedangMengerjakan: e.attempts.filter((a) => a.status === "MENGERJAKAN")
        .length,
    })),
  });
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  try {
    const body = await request.json();
    const mataKuliah =
      typeof body?.mataKuliah === "string" ? body.mataKuliah.trim() : "";
    const kodeMk =
      typeof body?.kodeMk === "string" ? body.kodeMk.trim().toUpperCase() : null;
    const deskripsi =
      typeof body?.deskripsi === "string" ? body.deskripsi.trim() : null;
    const durasiMenit = Number(body?.durasiMenit);
    const waktuMulai = new Date(body?.waktuMulai);
    const waktuSelesai = new Date(body?.waktuSelesai);
    const rawToken =
      typeof body?.token === "string" ? body.token.trim().toUpperCase() : "";
    const token = rawToken || generateExamToken(6);

    if (
      !mataKuliah ||
      !Number.isFinite(durasiMenit) ||
      durasiMenit < 5 ||
      Number.isNaN(waktuMulai.getTime()) ||
      Number.isNaN(waktuSelesai.getTime())
    ) {
      return NextResponse.json(
        { error: "Data ujian tidak lengkap atau format tanggal/durasi tidak valid." },
        { status: 400 }
      );
    }

    if (waktuSelesai <= waktuMulai) {
      return NextResponse.json(
        { error: "Waktu selesai harus lebih akhir daripada waktu mulai." },
        { status: 400 }
      );
    }

    const exam = await prisma.exam.create({
      data: {
        mataKuliah,
        kodeMk: kodeMk || null,
        deskripsi: deskripsi || null,
        durasiMenit: Math.round(durasiMenit),
        waktuMulai,
        waktuSelesai,
        token,
        acakSoal: Boolean(body?.acakSoal),
        acakOpsi: Boolean(body?.acakOpsi),
        tampilkanNilai:
          body?.tampilkanNilai === undefined ? true : Boolean(body.tampilkanNilai),
        aktif: body?.aktif === undefined ? true : Boolean(body.aktif),
        createdById: session.userId,
      },
    });

    return NextResponse.json({ exam }, { status: 201 });
  } catch (error) {
    console.error("Create exam error:", error);
    return NextResponse.json(
      { error: "Gagal membuat jadwal ujian baru." },
      { status: 500 }
    );
  }
}
