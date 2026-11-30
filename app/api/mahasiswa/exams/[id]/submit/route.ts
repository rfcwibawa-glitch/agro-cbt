import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateAttemptScores } from "@/lib/grading";
import { hitungGrade } from "@/lib/utils";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "MAHASISWA") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id: examId } = await context.params;
  try {
    const attempt = await prisma.examAttempt.findUnique({
      where: {
        examId_userId: {
          examId,
          userId: session.userId,
        },
      },
      include: {
        exam: {
          include: {
            _count: { select: { questions: true } },
          },
        },
        answers: true,
      },
    });

    if (!attempt) {
      return NextResponse.json(
        { error: "Sesi ujian tidak ditemukan." },
        { status: 404 }
      );
    }

    let finalAttempt = attempt;
    if (attempt.status !== "SELESAI") {
      await prisma.examAttempt.update({
        where: { id: attempt.id },
        data: {
          status: "SELESAI",
          selesaiPada: new Date(),
        },
      });
      const scored = await recalculateAttemptScores(attempt.id);
      finalAttempt = {
        ...attempt,
        status: scored.status,
        selesaiPada: scored.selesaiPada,
        nilaiPg: scored.nilaiPg,
        nilaiEsai: scored.nilaiEsai,
        totalNilai: scored.totalNilai,
        esaiSudahDinilai: scored.esaiSudahDinilai,
      };
    }

    const totalSoal = attempt.exam._count.questions;
    const totalDijawab = attempt.answers.filter(
      (a) => a.jawaban !== null && a.jawaban.trim() !== ""
    ).length;

    const showScore =
      attempt.exam.tampilkanNilai && finalAttempt.totalNilai !== null;

    return NextResponse.json({
      message: "Ujian berhasil dikumpulkan.",
      summary: {
        status: finalAttempt.status,
        selesaiPada: finalAttempt.selesaiPada,
        totalSoal,
        totalDijawab,
        tampilkanNilai: attempt.exam.tampilkanNilai,
        nilaiPg: showScore ? finalAttempt.nilaiPg : null,
        nilaiEsai: showScore ? finalAttempt.nilaiEsai : null,
        totalNilai: showScore ? finalAttempt.totalNilai : null,
        esaiSudahDinilai: finalAttempt.esaiSudahDinilai,
        grade:
          showScore && finalAttempt.totalNilai !== null
            ? hitungGrade(finalAttempt.totalNilai)
            : null,
      },
    });
  } catch (error) {
    console.error("Submit exam error:", error);
    return NextResponse.json(
      { error: "Gagal mengumpulkan jawaban ujian." },
      { status: 500 }
    );
  }
}
