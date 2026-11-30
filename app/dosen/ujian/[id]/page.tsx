import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { PortalHeader } from "@/components/portal-header";
import { DosenExamManageClient } from "@/components/dosen/dosen-exam-manage-client";

export default async function DosenExamManagePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ tab?: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.role !== "ADMIN_DOSEN") redirect("/mahasiswa");

  const { id } = await params;
  const { tab } = await searchParams;

  return (
    <div className="min-h-screen bg-slate-50">
      <PortalHeader
        nama={session.nama}
        role="ADMIN_DOSEN"
        subtitle="Manajemen Bank Soal, Pemantauan & Penilaian UAS"
      />
      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <DosenExamManageClient examId={id} initialTab={tab} />
      </main>
    </div>
  );
}
