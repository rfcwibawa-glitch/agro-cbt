import { cookies } from "next/headers";
import { SignJWT, jwtVerify } from "jose";

export const SESSION_COOKIE_NAME = "cbt_session";

export type UserRole = "MAHASISWA" | "ADMIN_DOSEN";

export interface SessionPayload {
  userId: string;
  nama: string;
  role: UserRole;
  nim?: string | null;
  nidn?: string | null;
  email?: string | null;
  prodi?: string | null;
}

function getSecretKey(): Uint8Array {
  const secret =
    process.env.JWT_SECRET ||
    "cbt-uas-universitas-default-dev-secret-key-2026";
  return new TextEncoder().encode(secret);
}

export async function signSessionToken(
  payload: SessionPayload
): Promise<string> {
  return new SignJWT({ ...payload })
    .setProtectedHeader({ alg: "HS256" })
    .setIssuedAt()
    .setExpirationTime("12h")
    .sign(getSecretKey());
}

export async function verifySessionToken(
  token: string
): Promise<SessionPayload | null> {
  try {
    const { payload } = await jwtVerify(token, getSecretKey());
    if (
      typeof payload.userId !== "string" ||
      typeof payload.nama !== "string" ||
      (payload.role !== "MAHASISWA" && payload.role !== "ADMIN_DOSEN")
    ) {
      return null;
    }
    return {
      userId: payload.userId,
      nama: payload.nama,
      role: payload.role,
      nim: typeof payload.nim === "string" ? payload.nim : null,
      nidn: typeof payload.nidn === "string" ? payload.nidn : null,
      email: typeof payload.email === "string" ? payload.email : null,
      prodi: typeof payload.prodi === "string" ? payload.prodi : null,
    };
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return verifySessionToken(token);
}
