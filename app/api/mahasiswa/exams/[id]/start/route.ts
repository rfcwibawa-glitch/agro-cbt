import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function shuffleArray<T>(items: T[]): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

export async function POST(
  request: Request,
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
    const body = await request.json().catch(() => ({}));
    const tokenInput =
      typeof body?.token === "string" ? body.token.trim().toUpperCase() : "";

    const exam = await prisma.exam.findUnique({
      where: { id: examId },
      include: {
        questions: {
          orderBy: [{ urutan: "asc" }, { createdAt: "asc" }],
        },
      },
    });

    if (!exam || !exam.aktif) {
      return NextResponse.json(
        { error: "Ujian tidak ditemukan atau sedang nonaktif." },
        { status: 404 }
      );
    }

    if (exam.questions.length === 0) {
      return NextResponse.json(
        { error: "Soal ujian belum tersedia. Hubungi dosen pengampu." },
        { status: 400 }
      );
    }

    const existingAttempt = await prisma.examAttempt.findUnique({
      where: {
        examId_userId: {
          examId,
          userId: session.userId,
        },
      },
    });

    if (existingAttempt) {
      if (existingAttempt.status === "SELESAI") {
        return NextResponse.json(
          { error: "Anda sudah menyelesaikan ujian ini." },
          { status: 400 }
        );
      }
      // Sesi masih berlangsung -> langsung lanjutkan
      return NextResponse.json({
        attemptId: existingAttempt.id,
        resumed: true,
      });
    }

    const now = new Date();
    if (now < exam.waktuMulai) {
      return NextResponse.json(
        { error: "Ujian belum dimulai sesuai jadwal yang ditetapkan." },
        { status: 400 }
      );
    }
    if (now > exam.waktuSelesai) {
      return NextResponse.json(
        { error: "Waktu pelaksanaan ujian telah berakhir." },
        { status: 400 }
      );
    }

    if (!tokenInput || tokenInput !== exam.token.trim().toUpperCase()) {
      return NextResponse.json(
        {
          error:
            "Token ujian tidak valid. Silakan periksa kembali token dari dosen pengawas.",
        },
        { status: 403 }
      );
    }

    const questionOrder = exam.acakSoal
      ? shuffleArray(exam.questions.map((q) => q.id))
      : exam.questions.map((q) => q.id);

    const optionOrders: Record<string, string[]> = {};
    if (exam.acakOpsi) {
      for (const q of exam.questions) {
        if (q.tipe === "PILIHAN_GANDA" && Array.isArray(q.opsi)) {
          const keys = (q.opsi as { key: string }[]).map((o) => o.key);
          optionOrders[q.id] = shuffleArray(keys);
        }
      }
    }

    const attempt = await prisma.examAttempt.create({
      data: {
        examId,
        userId: session.userId,
        status: "MENGERJAKAN",
        mulaiPada: now,
        questionOrder,
        optionOrders,
      },
    });

    return NextResponse.json({ attemptId: attempt.id, resumed: false });
  } catch (error) {
    console.error("Start exam error:", error);
    return NextResponse.json(
      { error: "Gagal memulai sesi ujian." },
      { status: 500 }
    );
  }
}
