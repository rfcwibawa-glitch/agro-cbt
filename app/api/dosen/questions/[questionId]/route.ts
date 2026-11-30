import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { questionId } = await context.params;
  try {
    const body = await request.json();
    const tipe = body?.tipe === "ESAI" ? "ESAI" : "PILIHAN_GANDA";
    const pertanyaan =
      typeof body?.pertanyaan === "string" ? body.pertanyaan.trim() : "";
    const gambarUrl =
      typeof body?.gambarUrl === "string" && body.gambarUrl.trim()
        ? body.gambarUrl.trim()
        : null;
    const bobot = Number(body?.bobot);

    if (!pertanyaan) {
      return NextResponse.json(
        { error: "Teks pertanyaan wajib diisi." },
        { status: 400 }
      );
    }
    if (!Number.isFinite(bobot) || bobot <= 0) {
      return NextResponse.json(
        { error: "Bobot nilai soal harus lebih dari 0." },
        { status: 400 }
      );
    }

    let opsi: { key: string; text: string }[] | null = null;
    let kunciJawaban: string | null = null;

    if (tipe === "PILIHAN_GANDA") {
      if (!Array.isArray(body?.opsi) || body.opsi.length < 4 || body.opsi.length > 5) {
        return NextResponse.json(
          { error: "Soal pilihan ganda harus memiliki 4 sampai 5 opsi jawaban." },
          { status: 400 }
        );
      }
      const parsedOpsi: { key: string; text: string }[] = body.opsi.map(
        (item: { key: string; text: string }) => ({
          key: String(item.key).trim().toUpperCase(),
          text: String(item.text || "").trim(),
        })
      );
      if (parsedOpsi.some((o) => !o.text)) {
        return NextResponse.json(
          { error: "Seluruh teks pilihan jawaban tidak boleh kosong." },
          { status: 400 }
        );
      }
      const kunci =
        typeof body?.kunciJawaban === "string"
          ? body.kunciJawaban.trim().toUpperCase()
          : "";
      if (!parsedOpsi.some((o) => o.key === kunci)) {
        return NextResponse.json(
          { error: "Kunci jawaban harus sesuai dengan salah satu opsi." },
          { status: 400 }
        );
      }
      opsi = parsedOpsi;
      kunciJawaban = kunci;
    }

    const question = await prisma.question.update({
      where: { id: questionId },
      data: {
        tipe,
        pertanyaan,
        gambarUrl,
        opsi: opsi ?? [],
        kunciJawaban,
        bobot,
      },
    });

    return NextResponse.json({ question });
  } catch (error) {
    console.error("Update question error:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui soal." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ questionId: string }> }
) {
  const session = await getSession();
  if (!session) {
    return NextResponse.json({ error: "Belum terautentikasi." }, { status: 401 });
  }
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { questionId } = await context.params;
  try {
    await prisma.question.delete({ where: { id: questionId } });
    return NextResponse.json({ message: "Soal berhasil dihapus." });
  } catch (error) {
    console.error("Delete question error:", error);
    return NextResponse.json(
      { error: "Gagal menghapus soal." },
      { status: 500 }
    );
  }
}
