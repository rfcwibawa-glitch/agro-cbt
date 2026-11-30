import { redirect } from "next/navigation";
import { getSession } from "@/lib/auth";
import { ExamInterfaceClient } from "@/components/mahasiswa/exam-interface-client";

export default async function UjianPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const session = await getSession();
  if (!session) redirect("/");
  if (session.role !== "MAHASISWA") redirect("/dosen");

  const { id } = await params;
  return <ExamInterfaceClient examId={id} />;
}
