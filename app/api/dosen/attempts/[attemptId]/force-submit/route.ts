import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { recalculateAttemptScores } from "@/lib/grading";

export async function POST(
  _request: Request,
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
    await prisma.examAttempt.update({
      where: { id: attemptId },
      data: {
        status: "SELESAI",
        selesaiPada: new Date(),
      },
    });

    const updated = await recalculateAttemptScores(attemptId);
    return NextResponse.json({
      message: "Ujian mahasiswa berhasil dihentikan paksa.",
      attempt: updated,
    });
  } catch (error) {
    console.error("Force submit error:", error);
    return NextResponse.json(
      { error: "Gagal menghentikan ujian mahasiswa." },
      { status: 500 }
    );
  }
}
