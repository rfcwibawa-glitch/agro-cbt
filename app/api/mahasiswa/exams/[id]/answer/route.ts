import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    const body = await request.json();
    const questionId =
      typeof body?.questionId === "string" ? body.questionId : "";

    if (!questionId) {
      return NextResponse.json(
        { error: "ID soal wajib disertakan." },
        { status: 400 }
      );
    }

    const attempt = await prisma.examAttempt.findUnique({
      where: {
        examId_userId: {
          examId,
          userId: session.userId,
        },
      },
      include: { exam: true },
    });

    if (!attempt) {
      return NextResponse.json(
        { error: "Sesi ujian tidak ditemukan." },
        { status: 404 }
      );
    }

    if (attempt.status === "SELESAI") {
      return NextResponse.json(
        { error: "Ujian sudah selesai dan tidak dapat diubah." },
        { status: 400 }
      );
    }

    // Validasi sisa waktu dengan toleransi jaringan 15 detik
    const durasiDeadline =
      attempt.mulaiPada.getTime() + attempt.exam.durasiMenit * 60 * 1000;
    const effectiveDeadline = Math.min(
      durasiDeadline,
      attempt.exam.waktuSelesai.getTime()
    );
    if (Date.now() > effectiveDeadline + 15_000) {
      return NextResponse.json(
        { error: "Waktu ujian telah habis." },
        { status: 400 }
      );
    }

    const updateData: { jawaban?: string | null; raguRagu?: boolean } = {};
    if (body?.jawaban !== undefined) {
      updateData.jawaban =
        typeof body.jawaban === "string" ? body.jawaban : null;
    }
    if (body?.raguRagu !== undefined) {
      updateData.raguRagu = Boolean(body.raguRagu);
    }

    const saved = await prisma.answer.upsert({
      where: {
        attemptId_questionId: {
          attemptId: attempt.id,
          questionId,
        },
      },
      update: updateData,
      create: {
        attemptId: attempt.id,
        questionId,
        jawaban: updateData.jawaban ?? null,
        raguRagu: updateData.raguRagu ?? false,
      },
    });

    return NextResponse.json({
      saved: true,
      updatedAt: saved.updatedAt,
    });
  } catch (error) {
    console.error("Save answer error:", error);
    return NextResponse.json(
      { error: "Gagal menyimpan jawaban otomatis." },
      { status: 500 }
    );
  }
}
