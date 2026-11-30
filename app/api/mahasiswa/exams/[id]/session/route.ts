import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateAttemptScores } from "@/lib/grading";
import { hitungGrade } from "@/lib/utils";

interface RawOption {
  key: string;
  text: string;
}

export async function GET(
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
  let attempt = await prisma.examAttempt.findUnique({
    where: {
      examId_userId: {
        examId,
        userId: session.userId,
      },
    },
    include: {
      exam: {
        include: {
          questions: {
            orderBy: [{ urutan: "asc" }, { createdAt: "asc" }],
          },
        },
      },
      answers: true,
    },
  });

  if (!attempt) {
    return NextResponse.json(
      { error: "Sesi ujian belum dimulai. Silakan masukkan token ujian terlebih dahulu." },
      { status: 404 }
    );
  }

  const now = new Date();
  const durasiDeadline = new Date(
    attempt.mulaiPada.getTime() + attempt.exam.durasiMenit * 60 * 1000
  );
  const effectiveDeadline =
    durasiDeadline < attempt.exam.waktuSelesai
      ? durasiDeadline
      : attempt.exam.waktuSelesai;

  let sisaDetik = Math.max(
    0,
    Math.floor((effectiveDeadline.getTime() - now.getTime()) / 1000)
  );

  // Auto-submit otomatis di server apabila waktu sudah habis
  if (attempt.status === "MENGERJAKAN" && sisaDetik <= 0) {
    await prisma.examAttempt.update({
      where: { id: attempt.id },
      data: {
        status: "SELESAI",
        selesaiPada: now,
      },
    });
    const updated = await recalculateAttemptScores(attempt.id);
    attempt = {
      ...attempt,
      status: updated.status,
      selesaiPada: updated.selesaiPada,
      nilaiPg: updated.nilaiPg,
      nilaiEsai: updated.nilaiEsai,
      totalNilai: updated.totalNilai,
      esaiSudahDinilai: updated.esaiSudahDinilai,
    };
    sisaDetik = 0;
  }

  const questionMap = new Map(attempt.exam.questions.map((q) => [q.id, q]));
  const storedOrder = Array.isArray(attempt.questionOrder)
    ? (attempt.questionOrder as string[])
    : attempt.exam.questions.map((q) => q.id);

  // Pastikan urutan valid termasuk jika ada soal tambahan
  const orderedIds = [
    ...storedOrder.filter((id) => questionMap.has(id)),
    ...attempt.exam.questions
      .map((q) => q.id)
      .filter((id) => !storedOrder.includes(id)),
  ];

  const optionOrders =
    attempt.optionOrders && typeof attempt.optionOrders === "object"
      ? (attempt.optionOrders as Record<string, string[]>)
      : {};

  const questions = orderedIds.map((qId, index) => {
    const q = questionMap.get(qId)!;
    let formattedOptions: RawOption[] = [];

    if (q.tipe === "PILIHAN_GANDA" && Array.isArray(q.opsi)) {
      const rawOptions = q.opsi as unknown as RawOption[];
      const customOrder = optionOrders[q.id];
      if (Array.isArray(customOrder) && customOrder.length > 0) {
        const optMap = new Map(rawOptions.map((o) => [o.key, o]));
        formattedOptions = [
          ...customOrder.map((k) => optMap.get(k)).filter(Boolean),
          ...rawOptions.filter((o) => !customOrder.includes(o.key)),
        ] as RawOption[];
      } else {
        formattedOptions = rawOptions;
      }
    }

    return {
      id: q.id,
      nomor: index + 1,
      tipe: q.tipe,
      pertanyaan: q.pertanyaan,
      gambarUrl: q.gambarUrl,
      opsi: formattedOptions,
    };
  });

  const answers: Record<string, { jawaban: string; raguRagu: boolean }> = {};
  for (const ans of attempt.answers) {
    answers[ans.questionId] = {
      jawaban: ans.jawaban ?? "",
      raguRagu: ans.raguRagu,
    };
  }

  const totalDijawab = attempt.answers.filter(
    (a) => a.jawaban !== null && a.jawaban.trim() !== ""
  ).length;
  const totalRagu = attempt.answers.filter((a) => a.raguRagu).length;

  const showScore =
    attempt.exam.tampilkanNilai &&
    attempt.status === "SELESAI" &&
    attempt.totalNilai !== null;

  return NextResponse.json({
    attemptId: attempt.id,
    status: attempt.status,
    sisaDetik,
    jumlahPelanggaran: attempt.jumlahPelanggaran,
    mulaiPada: attempt.mulaiPada,
    selesaiPada: attempt.selesaiPada,
    exam: {
      id: attempt.exam.id,
      mataKuliah: attempt.exam.mataKuliah,
      kodeMk: attempt.exam.kodeMk,
      durasiMenit: attempt.exam.durasiMenit,
      tampilkanNilai: attempt.exam.tampilkanNilai,
    },
    questions,
    answers,
    summary: {
      totalSoal: questions.length,
      totalDijawab,
      totalRagu,
      totalBelumDijawab: Math.max(0, questions.length - totalDijawab),
      nilaiPg: showScore ? attempt.nilaiPg : null,
      nilaiEsai: showScore ? attempt.nilaiEsai : null,
      totalNilai: showScore ? attempt.totalNilai : null,
      esaiSudahDinilai: attempt.esaiSudahDinilai,
      grade:
        showScore && attempt.totalNilai !== null
          ? hitungGrade(attempt.totalNilai)
          : null,
    },
  });
}
