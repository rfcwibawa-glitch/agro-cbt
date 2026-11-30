import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

function generateExamToken(length = 6): string {
  const chars = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let result = "";
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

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
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
  }

  return NextResponse.json({ exam });
}

export async function PATCH(
  request: Request,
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
  try {
    const body = await request.json();

    if (body?.refreshToken) {
      const updated = await prisma.exam.update({
        where: { id },
        data: { token: generateExamToken(6) },
      });
      return NextResponse.json({ exam: updated });
    }

    const data: Record<string, unknown> = {};
    if (typeof body?.mataKuliah === "string" && body.mataKuliah.trim()) {
      data.mataKuliah = body.mataKuliah.trim();
    }
    if (body?.kodeMk !== undefined) {
      data.kodeMk =
        typeof body.kodeMk === "string" && body.kodeMk.trim()
          ? body.kodeMk.trim().toUpperCase()
          : null;
    }
    if (body?.deskripsi !== undefined) {
      data.deskripsi =
        typeof body.deskripsi === "string" && body.deskripsi.trim()
          ? body.deskripsi.trim()
          : null;
    }
    if (body?.durasiMenit !== undefined) {
      const durasi = Number(body.durasiMenit);
      if (!Number.isFinite(durasi) || durasi < 5) {
        return NextResponse.json(
          { error: "Durasi ujian minimal 5 menit." },
          { status: 400 }
        );
      }
      data.durasiMenit = Math.round(durasi);
    }
    if (body?.waktuMulai !== undefined) {
      data.waktuMulai = new Date(body.waktuMulai);
    }
    if (body?.waktuSelesai !== undefined) {
      data.waktuSelesai = new Date(body.waktuSelesai);
    }
    if (typeof body?.token === "string" && body.token.trim()) {
      data.token = body.token.trim().toUpperCase();
    }
    if (body?.acakSoal !== undefined) data.acakSoal = Boolean(body.acakSoal);
    if (body?.acakOpsi !== undefined) data.acakOpsi = Boolean(body.acakOpsi);
    if (body?.tampilkanNilai !== undefined) {
      data.tampilkanNilai = Boolean(body.tampilkanNilai);
    }
    if (body?.aktif !== undefined) data.aktif = Boolean(body.aktif);

    const updated = await prisma.exam.update({
      where: { id },
      data,
    });

    return NextResponse.json({ exam: updated });
  } catch (error) {
    console.error("Update exam error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui pengaturan ujian." },
      { status: 500 }
    );
  }
}

export async function DELETE(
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
  try {
    await prisma.exam.delete({ where: { id } });
    return NextResponse.json({ message: "Ujian berhasil dihapus." });
  } catch (error) {
    console.error("Delete exam error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus ujian." },
      { status: 500 }
    );
  }
}
