import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id } = await context.params;
  const exam = await prisma.exam.findUnique({
    where: { id },
    include: {
      _count: { select: { questions: true } },
      attempts: {
        orderBy: { mulaiPada: "desc" },
        include: {
          user: {
            select: { id: true, nama: true, nim: true, prodi: true },
          },
          answers: {
            select: { jawaban: true },
          },
          violations: {
            orderBy: { waktu: "desc" },
            take: 5,
          },
        },
      },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
  }

  const totalSoal = exam._count.questions;

  return NextResponse.json({
    exam: {
      id: exam.id,
      mataKuliah: exam.mataKuliah,
      kodeMk: exam.kodeMk,
      token: exam.token,
      durasiMenit: exam.durasiMenit,
      totalSoal,
    },
    participants: exam.attempts.map((a) => {
      const answeredCount = a.answers.filter(
        (ans) => ans.jawaban !== null && ans.jawaban.trim() !== ""
      ).length;
      return {
        attemptId: a.id,
        userId: a.user.id,
        nama: a.user.nama,
        nim: a.user.nim ?? "-",
        prodi: a.user.prodi ?? "-",
        status: a.status,
        mulaiPada: a.mulaiPada,
        selesaiPada: a.selesaiPada,
        progresTerjawab: answeredCount,
        totalSoal,
        jumlahPelanggaran: a.jumlahPelanggaran,
        violations: a.violations,
      };
    }),
  });
}
