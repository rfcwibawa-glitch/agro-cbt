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
    const body = await request.json().catch(() => ({}));
    const jenis =
      typeof body?.jenis === "string" ? body.jenis : "TAB_SWITCH";
    const keterangan =
      typeof body?.keterangan === "string"
        ? body.keterangan
        : "Mahasiswa terdeteksi meninggalkan halaman ujian.";

    const attempt = await prisma.examAttempt.findUnique({
      where: {
        examId_userId: {
          examId,
          userId: session.userId,
        },
      },
    });

    if (!attempt || attempt.status === "SELESAI") {
      return NextResponse.json({ ignored: true });
    }

    const updated = await prisma.$transaction(async (tx) => {
      await tx.violationLog.create({
        data: {
          attemptId: attempt.id,
          jenis,
          keterangan,
        },
      });

      return tx.examAttempt.update({
        where: { id: attempt.id },
        data: {
          jumlahPelanggaran: { increment: 1 },
        },
      });
    });

    return NextResponse.json({
      jumlahPelanggaran: updated.jumlahPelanggaran,
    });
  } catch (error) {
    console.error("Violation log error:", error);
    return NextResponse.json(
      { error: "Gagal mencatat pelanggaran." },
      { status: 500 }
    );
  }
}
