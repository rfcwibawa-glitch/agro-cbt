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
  if (session.role !== "ADMIN_DOSEN") {
    return NextResponse.json({ error: "Akses ditolak." }, { status: 403 });
  }

  const { id: examId } = await context.params;
  try {
    const body = await request.json();
    const tipe = body?.tipe === "ESAI" ? "ESAI" : "PILIHAN_GANDA";
    const pertanyaan =
      typeof body?.pertanyaan === "string" ? body.pertanyaan.trim() : "";
    const gambarUrl =
      typeof body?.gambarUrl === "string" && body.gambarUrl.trim()
        ? body.gambarUrl.trim()
        : null;
    const bobot = Number(body?.bobot ?? (tipe === "ESAI" ? 20 : 5));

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

    let opsi: { key: string; text: string }[] | undefined;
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

    const maxOrder = await prisma.question.aggregate({
      where: { examId },
      _max: { urutan: true },
    });

    const question = await prisma.question.create({
      data: {
        examId,
        urutan: (maxOrder._max.urutan ?? 0) + 1,
        tipe,
        pertanyaan,
        gambarUrl,
        opsi: opsi ?? undefined,
        kunciJawaban,
        bobot,
      },
    });

    return NextResponse.json({ question }, { status: 201 });
  } catch (error) {
    console.error("Create question error:", error);
    return NextResponse.json(
      { error: "Gagal menambahkan soal." },
      { status: 500 }
    );
  }
}
