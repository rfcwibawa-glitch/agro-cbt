import { prisma } from "@/lib/prisma";

function round2(num: number): number {
  return Math.round(num * 100) / 100;
}

export async function recalculateAttemptScores(attemptId: string) {
  const attempt = await prisma.examAttempt.findUnique({
    where: { id: attemptId },
    include: {
      exam: {
        include: {
          questions: true,
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    throw new Error("Sesi ujian tidak ditemukan.");
  }

  const answerMap = new Map(
    attempt.answers.map((ans) => [ans.questionId, ans])
  );

  let skorPgDiperoleh = 0;
  let skorPgMaksimal = 0;
  let skorEsaiDiperoleh = 0;
  let skorEsaiMaksimal = 0;
  let jumlahEsai = 0;
  let jumlahEsaiDinilai = 0;

  for (const question of attempt.exam.questions) {
    const answer = answerMap.get(question.id);
    if (question.tipe === "PILIHAN_GANDA") {
      skorPgMaksimal += question.bobot;
      if (
        answer?.jawaban &&
        question.kunciJawaban &&
        answer.jawaban.trim().toUpperCase() ===
          question.kunciJawaban.trim().toUpperCase()
      ) {
        skorPgDiperoleh += question.bobot;
      }
    } else {
      jumlahEsai += 1;
      skorEsaiMaksimal += question.bobot;
      if (answer && answer.nilaiEsai !== null && answer.nilaiEsai !== undefined) {
        jumlahEsaiDinilai += 1;
        skorEsaiDiperoleh += Math.min(Math.max(answer.nilaiEsai, 0), question.bobot);
      }
    }
  }

  const semuaEsaiDinilai = jumlahEsai === 0 || jumlahEsaiDinilai === jumlahEsai;
  const totalMaksimal = skorPgMaksimal + skorEsaiMaksimal;

  const nilaiPg =
    skorPgMaksimal > 0 ? round2((skorPgDiperoleh / skorPgMaksimal) * 100) : null;

  const nilaiEsai =
    jumlahEsai > 0 && semuaEsaiDinilai && skorEsaiMaksimal > 0
      ? round2((skorEsaiDiperoleh / skorEsaiMaksimal) * 100)
      : null;

  const totalNilai =
    totalMaksimal > 0
      ? round2(((skorPgDiperoleh + skorEsaiDiperoleh) / totalMaksimal) * 100)
      : 0;

  return prisma.examAttempt.update({
    where: { id: attemptId },
    data: {
      nilaiPg,
      nilaiEsai,
      totalNilai,
      esaiSudahDinilai: semuaEsaiDinilai,
    },
  });
}
