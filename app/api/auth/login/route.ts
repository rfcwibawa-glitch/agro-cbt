import { NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/prisma";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const mode = body?.mode;
    const identifier =
      typeof body?.identifier === "string" ? body.identifier.trim() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Mohon lengkapi identitas login dan kata sandi Anda." },
        { status: 400 }
      );
    }

    if (mode !== "MAHASISWA" && mode !== "ADMIN_DOSEN") {
      return NextResponse.json(
        { error: "Jenis akun tidak valid." },
        { status: 400 }
      );
    }

    const user =
      mode === "MAHASISWA"
        ? await prisma.user.findFirst({
            where: {
              role: "MAHASISWA",
              nim: identifier,
            },
          })
        : await prisma.user.findFirst({
            where: {
              role: "ADMIN_DOSEN",
              OR: [
                { email: identifier.toLowerCase() },
                { nidn: identifier },
              ],
            },
          });

    if (!user) {
      return NextResponse.json(
        {
          error:
            mode === "MAHASISWA"
              ? "NIM atau kata sandi tidak sesuai."
              : "NIDN/Email atau kata sandi tidak sesuai.",
        },
        { status: 401 }
      );
    }

    const passwordValid = await bcrypt.compare(password, user.passwordHash);
    if (!passwordValid) {
      return NextResponse.json(
        {
          error:
            mode === "MAHASISWA"
              ? "NIM atau kata sandi tidak sesuai."
              : "NIDN/Email atau kata sandi tidak sesuai.",
        },
        { status: 401 }
      );
    }

    const sessionPayload = {
      userId: user.id,
      nama: user.nama,
      role: user.role,
      nim: user.nim,
      nidn: user.nidn,
      email: user.email,
      prodi: user.prodi,
    };

    const token = await signSessionToken(sessionPayload);

    const response = NextResponse.json({
      message: "Berhasil masuk ke sistem.",
      user: sessionPayload,
    });

    response.cookies.set({
      name: SESSION_COOKIE_NAME,
      value: token,
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 12,
    });

    return response;
  } catch (error) {
    console.error("Login error:", error);
    const errObj = error as { code?: string; name?: string; message?: string };

    if (!process.env.DATABASE_URL) {
      return NextResponse.json(
        {
          error:
            "Konfigurasi DATABASE_URL belum ditemukan di environment server. Pastikan sudah ditambahkan di Vercel lalu lakukan Redeploy.",
        },
        { status: 500 }
      );
    }

    if (errObj?.code === "P2021") {
      return NextResponse.json(
        {
          error:
            "Tabel basis data belum tersedia. Jalankan 'npx prisma db push' dan 'npx prisma db seed' ke database produksi.",
        },
        { status: 500 }
      );
    }

    if (
      errObj?.name === "PrismaClientInitializationError" ||
      errObj?.code === "P1001"
    ) {
      return NextResponse.json(
        {
          error:
            "Server gagal terhubung ke basis data PostgreSQL atau engine Prisma belum siap. Periksa DATABASE_URL dan Vercel Runtime Logs.",
        },
        { status: 500 }
      );
    }

    return NextResponse.json(
      { error: "Terjadi kesalahan pada server saat memproses autentikasi." },
      { status: 500 }
    );
  }
}
