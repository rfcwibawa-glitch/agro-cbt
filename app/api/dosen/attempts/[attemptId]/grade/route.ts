import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateAttemptScores } from "@/lib/grading";

export async function POST(
  request: Request,
  context: { params: Promise<{ attemptId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { attemptId } = await context.params;
  try {
    const body = await request.json();
    const grades = Array.isArray(body?.grades) ? body.grades : [];

    const attempt = await prisma.examAttempt.findUnique({
      where: { id: attemptId },
      include: { exam: { include: { questions: true } } },
    });

    if (!attempt) {
      return NextResponse.json(
        { error: "Sesi ujian tidak ditemukan." },
        { status: 404 }
      );
    }

    const questionMap = new Map(
      attempt.exam.questions.map((q) => [q.id, q])
    );

    for (const item of grades) {
      const q = questionMap.get(item.questionId);
      if (!q || q.tipe !== "ESAI") continue;

      const rawScore = Number(item.nilaiEsai);
      if (!Number.isFinite(rawScore) || rawScore < 0 || rawScore > q.bobot) {
        return NextResponse.json(
          {
            error: `Nilai esai untuk soal #${q.urutan} harus berada di antara 0 dan ${q.bobot}.`,
          },
          { status: 400 }
        );
      }

      const catatanDosen =
        typeof item.catatanDosen === "string"
          ? item.catatanDosen.trim()
          : null;

      await prisma.answer.upsert({
        where: {
          attemptId_questionId: {
            attemptId,
            questionId: q.id,
          },
        },
        update: {
          nilaiEsai: rawScore,
          catatanDosen,
        },
        create: {
          attemptId,
          questionId: q.id,
          jawaban: "",
          nilaiEsai: rawScore,
          catatanDosen,
        },
      });
    }

    const updated = await recalculateAttemptScores(attemptId);
    return NextResponse.json({
      message: "Nilai esai berhasil disimpan dan total nilai diperbarui.",
      attempt: updated,
    });
  } catch (error) {
    console.error("Save essay grades error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan nilai esai." },
      { status: 500 }
    );
  }
}
