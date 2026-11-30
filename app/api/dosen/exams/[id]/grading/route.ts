import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hitungGrade } from "@/lib/utils";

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
      questions: {
        orderBy: [{ urutan: "asc" }, { createdAt: "asc" }],
      },
      attempts: {
        orderBy: { user: { nim: "asc" } },
        include: {
          user: {
            select: { id: true, nama: true, nim: true, prodi: true },
          },
          answers: true,
        },
      },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
  }

  const essayQuestions = exam.questions.filter((q) => q.tipe === "ESAI");

  return NextResponse.json({
    exam: {
      id: exam.id,
      mataKuliah: exam.mataKuliah,
      kodeMk: exam.kodeMk,
      hasEssay: essayQuestions.length > 0,
      essayQuestions: essayQuestions.map((q) => ({
        id: q.id,
        urutan: q.urutan,
        pertanyaan: q.pertanyaan,
        bobot: q.bobot,
      })),
    },
    attempts: exam.attempts.map((a) => {
      const answerMap = new Map(a.answers.map((ans) => [ans.questionId, ans]));
      const total = a.totalNilai ?? 0;
      return {
        attemptId: a.id,
        nama: a.user.nama,
        nim: a.user.nim ?? "-",
        prodi: a.user.prodi ?? "-",
        status: a.status,
        nilaiPg: a.nilaiPg,
        nilaiEsai: a.nilaiEsai,
        totalNilai: a.totalNilai,
        esaiSudahDinilai: a.esaiSudahDinilai,
        grade: a.status === "SELESAI" ? hitungGrade(total) : "-",
        selesaiPada: a.selesaiPada,
        essayAnswers: essayQuestions.map((q) => {
          const ans = answerMap.get(q.id);
          return {
            questionId: q.id,
            urutan: q.urutan,
            pertanyaan: q.pertanyaan,
            bobot: q.bobot,
            jawaban: ans?.jawaban ?? "",
            nilaiEsai: ans?.nilaiEsai ?? null,
            catatanDosen: ans?.catatanDosen ?? "",
          };
        }),
      };
    }),
  });
}
