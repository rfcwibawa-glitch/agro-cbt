import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { PortalHeader } from "@/components/portal-header";
import { DosenDashboardClient } from "@/components/dosen/dosen-dashboard-client";

export default async function DosenPage() {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.role !== "ADMIN_DOSEN") redirect("/mahasiswa");

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader
        nama={session.nama}
        role="ADMIN_DOSEN"
        subtitle={
          session.nidn
            ? `NIDN: ${session.nidn} • ${session.prodi ?? "Dosen Pengampu"}`
            : session.email ?? "Administrator Ujian"
        }
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <DosenDashboardClient />
      </main>
    </div>
  );
}
