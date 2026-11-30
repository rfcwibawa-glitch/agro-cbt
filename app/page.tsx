import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { LoginPortal } from "@/components/login-portal";

export default async function HomePage() {
  const session = await getSession();
  if (session) {
    redirect(session.role === "ADMIN_DOSEN" ? "/dosen" : "/mahasiswa");
  }

  return <LoginPortal />;
}
