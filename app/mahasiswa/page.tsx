import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { PortalHeader } from "@/components/portal-header";
import { MahasiswaDashboardClient } from "@/components/mahasiswa/mahasiswa-dashboard-client";

export default async function MahasiswaPage() {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.role !== "MAHASISWA") redirect("/dosen");

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader
        nama={session.nama}
        role="MAHASISWA"
        subtitle={`NIM: ${session.nim ?? "-"} • ${session.prodi ?? "Mahasiswa"}`}
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <MahasiswaDashboardClient />
      </main>
    </div>
  );
}
