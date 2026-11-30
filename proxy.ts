import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = token ? await verifySessionToken(token) : null;

  // Jika sudah login dan membuka halaman login (/), arahkan ke dashboard masing-masing
  if (pathname === "/") {
    if (session) {
      const target = session.role === "ADMIN_DOSEN" ? "/dosen" : "/mahasiswa";
      return NextResponse.redirect(new URL(target, request.url));
    }
    return NextResponse.next();
  }

  // Proteksi rute Mahasiswa dan Ujian
  if (pathname.startsWith("/mahasiswa") || pathname.startsWith("/ujian")) {
    if (!session) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    if (session.role !== "MAHASISWA") {
      return NextResponse.redirect(new URL("/dosen", request.url));
    }
    return NextResponse.next();
  }

  // Proteksi rute Dosen / Admin
  if (pathname.startsWith("/dosen")) {
    if (!session) {
      return NextResponse.redirect(new URL("/", request.url));
    }
    if (session.role !== "ADMIN_DOSEN") {
      return NextResponse.redirect(new URL("/mahasiswa", request.url));
    }
    return NextResponse.next();
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/", "/mahasiswa/:path*", "/ujian/:path*", "/dosen/:path*"],
};
