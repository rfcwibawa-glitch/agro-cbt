import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { prisma } from "@/lib/prisma";
import { hitungGrade } from "@/lib/utils";

function csvEscape(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  if (str.includes(",") || str.includes('"') || str.includes("\n")) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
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
      attempts: {
        orderBy: { user: { nim: "asc" } },
        include: {
          user: {
            select: { nama: true, nim: true, prodi: true },
          },
        },
      },
    },
  });

  if (!exam) {
    return NextResponse.json({ error: "Ujian tidak ditemukan." }, { status: 404 });
  }

  const header = [
    "NIM",
    "Nama",
    "Nilai PG",
    "Nilai Esai",
    "Total Nilai",
    "Grade",
  ].join(",");

  const rows = exam.attempts.map((a) => {
    const nilaiPg = a.nilaiPg !== null ? a.nilaiPg.toFixed(2) : "-";
    const nilaiEsai = a.nilaiEsai !== null ? a.nilaiEsai.toFixed(2) : "-";
    const totalNilai = a.totalNilai !== null ? a.totalNilai.toFixed(2) : "0.00";
    const grade =
      a.status === "SELESAI" && a.totalNilai !== null
        ? hitungGrade(a.totalNilai)
        : "-";

    return [
      csvEscape(a.user.nim ?? "-"),
      csvEscape(a.user.nama),
      csvEscape(nilaiPg),
      csvEscape(nilaiEsai),
      csvEscape(totalNilai),
      csvEscape(grade),
    ].join(",");
  });

  const csvContent = "\uFEFF" + [header, ...rows].join("\r\n");
  const safeSlug = exam.mataKuliah
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");

  return new NextResponse(csvContent, {
    status: 200,
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="rekap-nilai-${safeSlug}.csv"`,
    },
  });
}
