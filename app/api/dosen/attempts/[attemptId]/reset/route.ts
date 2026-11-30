import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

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
    await prisma.examAttempt.delete({
      where: { id: attemptId },
    });
    return NextResponse.json({
      message: "Sesi ujian mahasiswa berhasil direset. Mahasiswa dapat mengikuti ujian kembali.",
    });
  } catch (error) {
    console.error("Reset attempt error:", error);
    return NextResponse.json(
      { error: "Gagal mereset sesi ujian mahasiswa." },
      { status: 500 }
    );
  }
}
