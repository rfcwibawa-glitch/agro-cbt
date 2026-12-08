import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";

export async function GET() {
  const hasDatabaseUrl = Boolean(process.env.DATABASE_URL);
  const hasJwtSecret = Boolean(process.env.JWT_SECRET);

  if (!hasDatabaseUrl) {
    return NextResponse.json(
      {
        ok: false,
        hasDatabaseUrl,
        hasJwtSecret,
        error: "DATABASE_URL belum diatur di environment variables.",
      },
      { status: 500 }
    );
  }

  try {
    const userCount = await prisma.user.count();
    return NextResponse.json({
      ok: true,
      hasDatabaseUrl,
      hasJwtSecret,
      userCount,
    });
  } catch (error) {
    const err = error as { name?: string; code?: string; message?: string };
    return NextResponse.json(
      {
        ok: false,
        hasDatabaseUrl,
        hasJwtSecret,
        errorName: err?.name ?? "UnknownError",
        errorCode: err?.code ?? null,
        errorMessage: err?.message ?? "Gagal menghubungi basis data.",
      },
      { status: 500 }
    );
  }
}
