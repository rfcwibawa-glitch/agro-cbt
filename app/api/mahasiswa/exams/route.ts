import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hitungGrade } from "@/lib/utils";

export async function GET() {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "MAHASISWA") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const now = new Date();

  const exams = await prisma.exam.findMany({
    where: { aktif: true },
    orderBy: { waktuMulai: "asc" },
    include: {
      _count: { select: { questions: true } },
      attempts: {
        where: { userId: session.userId },
        take: 1,
      },
    },
  });

  return NextResponse.json({
    mahasiswa: {
      nama: session.nama,
      nim: session.nim ?? "-",
      prodi: session.prodi ?? "-",
    },
    exams: exams.map((exam) => {
      const attempt = exam.attempts[0] ?? null;

      let statusUjian: "Belum Mulai" | "Berlangsung" | "Selesai";
      if (attempt?.status === "SELESAI" || now > exam.waktuSelesai) {
        statusUjian = "Selesai";
      } else if (now < exam.waktuMulai) {
        statusUjian = "Belum Mulai";
      } else {
        statusUjian = "Berlangsung";
      }

      const showScore =
        exam.tampilkanNilai &&
        attempt?.status === "SELESAI" &&
        attempt.totalNilai !== null;

      return {
        id: exam.id,
        mataKuliah: exam.mataKuliah,
        kodeMk: exam.kodeMk,
        deskripsi: exam.deskripsi,
        durasiMenit: exam.durasiMenit,
        waktuMulai: exam.waktuMulai,
        waktuSelesai: exam.waktuSelesai,
        jumlahSoal: exam._count.questions,
        tampilkanNilai: exam.tampilkanNilai,
        statusUjian,
        attempt: attempt
          ? {
              id: attempt.id,
              status: attempt.status,
              mulaiPada: attempt.mulaiPada,
              selesaiPada: attempt.selesaiPada,
              totalNilai: showScore ? attempt.totalNilai : null,
              nilaiPg: showScore ? attempt.nilaiPg : null,
              nilaiEsai: showScore ? attempt.nilaiEsai : null,
              esaiSudahDinilai: attempt.esaiSudahDinilai,
              grade:
                showScore && attempt.totalNilai !== null
                  ? hitungGrade(attempt.totalNilai)
                  : null,
            }
          : null,
      };
    }),
  });
}
