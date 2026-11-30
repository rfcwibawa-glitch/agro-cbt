"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  Award,
  CheckCircle2,
  ClipboardList,
  Download,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  RotateCcw,
  StopCircle,
  Trash2,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { formatTanggalIndonesia } from "@/lib/utils";

interface OpsiItem {
  key: string;
  text: string;
}

interface QuestionItem {
  id: string;
  urutan: number;
  tipe: "PILIHAN_GANDA" | "ESAI";
  pertanyaan: string;
  gambarUrl: string | null;
  opsi: OpsiItem[] | null;
  kunciJawaban: string | null;
  bobot: number;
}

interface ExamDetail {
  id: string;
  mataKuliah: string;
  kodeMk: string | null;
  deskripsi: string | null;
  durasiMenit: number;
  waktuMulai: string;
  waktuSelesai: string;
  token: string;
  acakSoal: boolean;
  acakOpsi: boolean;
  tampilkanNilai: boolean;
  aktif: boolean;
  questions: QuestionItem[];
}

interface MonitoringParticipant {
  attemptId: string;
  userId: string;
  nama: string;
  nim: string;
  prodi: string;
  status: "MENGERJAKAN" | "SELESAI";
  mulaiPada: string;
  selesaiPada: string | null;
  progresTerjawab: number;
  totalSoal: number;
  jumlahPelanggaran: number;
}

interface EssayAnswerItem {
  questionId: string;
  urutan: number;
  pertanyaan: string;
  bobot: number;
  jawaban: string;
  nilaiEsai: number | null;
  catatanDosen: string;
}

interface GradingAttempt {
  attemptId: string;
  nama: string;
  nim: string;
  prodi: string;
  status: "MENGERJAKAN" | "SELESAI";
  nilaiPg: number | null;
  nilaiEsai: number | null;
  totalNilai: number | null;
  esaiSudahDinilai: boolean;
  grade: string;
  selesaiPada: string | null;
  essayAnswers: EssayAnswerItem[];
}

interface Props {
  examId: string;
  initialTab?: string;
}

const DEFAULT_OPSI: OpsiItem[] = [
  { key: "A", text: "" },
  { key: "B", text: "" },
  { key: "C", text: "" },
  { key: "D", text: "" },
  { key: "E", text: "" },
];

export function DosenExamManageClient({ examId, initialTab = "soal" }: Props) {
  const validTab =
    initialTab === "monitoring" || initialTab === "penilaian"
      ? initialTab
      : "soal";
  const [activeTab, setActiveTab] = useState(validTab);

  const [exam, setExam] = useState<ExamDetail | null>(null);
  const [participants, setParticipants] = useState<MonitoringParticipant[]>([]);
  const [gradingAttempts, setGradingAttempts] = useState<GradingAttempt[]>([]);
  const [hasEssay, setHasEssay] = useState(false);
  const [loading, setLoading] = useState(true);
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Modal Tambah/Edit Soal
  const [qModalOpen, setQModalOpen] = useState(false);
  const [editingQId, setEditingQId] = useState<string | null>(null);
  const [qTipe, setQTipe] = useState<"PILIHAN_GANDA" | "ESAI">("PILIHAN_GANDA");
  const [qPertanyaan, setQPertanyaan] = useState("");
  const [qGambarUrl, setQGambarUrl] = useState("");
  const [qBobot, setQBobot] = useState("5");
  const [qUseFiveOptions, setQUseFiveOptions] = useState(true);
  const [qOpsi, setQOpsi] = useState<OpsiItem[]>(DEFAULT_OPSI);
  const [qKunci, setQKunci] = useState("A");
  const [qError, setQError] = useState<string | null>(null);
  const [qSaving, setQSaving] = useState(false);

  // Modal Konfirmasi Monitoring (Force Submit / Reset)
  const [confirmAction, setConfirmAction] = useState<{
    type: "force-submit" | "reset";
    participant: MonitoringParticipant;
  } | null>(null);
  const [actionBusy, setActionBusy] = useState(false);

  // Modal Penilaian Esai
  const [gradingTarget, setGradingTarget] = useState<GradingAttempt | null>(null);
  const [essayScores, setEssayScores] = useState<
    Record<string, { nilai: string; catatan: string }>
  >({});
  const [gradingSaving, setGradingSaving] = useState(false);
  const [gradingError, setGradingError] = useState<string | null>(null);

  const loadExam = useCallback(async () => {
    const res = await fetch(`/api/dosen/exams/${examId}`, { cache: "no-store" });
    if (res.ok) {
      const data = await res.json();
      setExam(data.exam);
    }
    setLoading(false);
  }, [examId]);

  const loadMonitoring = useCallback(async () => {
    const res = await fetch(`/api/dosen/exams/${examId}/monitoring`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setParticipants(data.participants);
    }
  }, [examId]);

  const loadGrading = useCallback(async () => {
    const res = await fetch(`/api/dosen/exams/${examId}/grading`, {
      cache: "no-store",
    });
    if (res.ok) {
      const data = await res.json();
      setHasEssay(Boolean(data.exam?.hasEssay));
      setGradingAttempts(data.attempts);
    }
  }, [examId]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (!active) return;
      void loadExam();
      void loadMonitoring();
      void loadGrading();
    });
    return () => {
      active = false;
    };
  }, [loadExam, loadMonitoring, loadGrading]);

  // Live auto-refresh saat di tab monitoring
  useEffect(() => {
    if (activeTab !== "monitoring") return;
    const timer = setInterval(() => {
      loadMonitoring();
    }, 10000);
    return () => clearInterval(timer);
  }, [activeTab, loadMonitoring]);

  function openAddQuestion() {
    setEditingQId(null);
    setQTipe("PILIHAN_GANDA");
    setQPertanyaan("");
    setQGambarUrl("");
    setQBobot("5");
    setQUseFiveOptions(true);
    setQOpsi([
      { key: "A", text: "" },
      { key: "B", text: "" },
      { key: "C", text: "" },
      { key: "D", text: "" },
      { key: "E", text: "" },
    ]);
    setQKunci("A");
    setQError(null);
    setQModalOpen(true);
  }

  function openEditQuestion(q: QuestionItem) {
    setEditingQId(q.id);
    setQTipe(q.tipe);
    setQPertanyaan(q.pertanyaan);
    setQGambarUrl(q.gambarUrl ?? "");
    setQBobot(String(q.bobot));

    if (q.tipe === "PILIHAN_GANDA" && Array.isArray(q.opsi)) {
      const five = q.opsi.length >= 5;
      setQUseFiveOptions(five);
      const padded = ["A", "B", "C", "D", "E"].map((key) => {
        const found = q.opsi?.find((o) => o.key === key);
        return { key, text: found?.text ?? "" };
      });
      setQOpsi(padded);
      setQKunci(q.kunciJawaban ?? "A");
    } else {
      setQUseFiveOptions(true);
      setQOpsi([
        { key: "A", text: "" },
        { key: "B", text: "" },
        { key: "C", text: "" },
        { key: "D", text: "" },
        { key: "E", text: "" },
      ]);
      setQKunci("A");
    }
    setQError(null);
    setQModalOpen(true);
  }

  async function handleSaveQuestion(e: React.FormEvent) {
    e.preventDefault();
    setQError(null);
    setQSaving(true);

    try {
      const activeOptions = qUseFiveOptions ? qOpsi : qOpsi.slice(0, 4);
      const effectiveKunci =
        !qUseFiveOptions && qKunci === "E" ? "A" : qKunci;

      const payload = {
        tipe: qTipe,
        pertanyaan: qPertanyaan,
        gambarUrl: qGambarUrl || null,
        bobot: Number(qBobot),
        opsi: qTipe === "PILIHAN_GANDA" ? activeOptions : undefined,
        kunciJawaban: qTipe === "PILIHAN_GANDA" ? effectiveKunci : undefined,
      };

      const url = editingQId
        ? `/api/dosen/questions/${editingQId}`
        : `/api/dosen/exams/${examId}/questions`;
      const method = editingQId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setQError(data.error || "Gagal menyimpan soal.");
        return;
      }

      setQModalOpen(false);
      await Promise.all([loadExam(), loadGrading()]);
    } catch {
      setQError("Terjadi kesalahan saat menyimpan soal.");
    } finally {
      setQSaving(false);
    }
  }

  async function handleDeleteQuestion(questionId: string) {
    const res = await fetch(`/api/dosen/questions/${questionId}`, {
      method: "DELETE",
    });
    if (res.ok) {
      await Promise.all([loadExam(), loadGrading()]);
    }
  }

  async function handleRefreshToken() {
    const res = await fetch(`/api/dosen/exams/${examId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: true }),
    });
    if (res.ok) {
      setFeedbackMsg("Token ujian berhasil diperbarui.");
      await loadExam();
      setTimeout(() => setFeedbackMsg(null), 3000);
    }
  }

  async function handleMonitoringAction() {
    if (!confirmAction) return;
    setActionBusy(true);
    try {
      const endpoint =
        confirmAction.type === "force-submit"
          ? `/api/dosen/attempts/${confirmAction.participant.attemptId}/force-submit`
          : `/api/dosen/attempts/${confirmAction.participant.attemptId}/reset`;

      const res = await fetch(endpoint, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setFeedbackMsg(data.message);
        setConfirmAction(null);
        await Promise.all([loadMonitoring(), loadGrading()]);
        setTimeout(() => setFeedbackMsg(null), 4000);
      }
    } finally {
      setActionBusy(false);
    }
  }

  function openEssayModal(attempt: GradingAttempt) {
    setGradingTarget(attempt);
    const initial: Record<string, { nilai: string; catatan: string }> = {};
    for (const item of attempt.essayAnswers) {
      initial[item.questionId] = {
        nilai: item.nilaiEsai !== null ? String(item.nilaiEsai) : "",
        catatan: item.catatanDosen ?? "",
      };
    }
    setEssayScores(initial);
    setGradingError(null);
  }

  async function handleSaveEssayGrades(e: React.FormEvent) {
    e.preventDefault();
    if (!gradingTarget) return;
    setGradingError(null);
    setGradingSaving(true);

    try {
      const grades = gradingTarget.essayAnswers.map((item) => {
        const entry = essayScores[item.questionId];
        return {
          questionId: item.questionId,
          nilaiEsai: Number(entry?.nilai ?? 0),
          catatanDosen: entry?.catatan ?? "",
        };
      });

      const res = await fetch(
        `/api/dosen/attempts/${gradingTarget.attemptId}/grade`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ grades }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setGradingError(data.error || "Gagal menyimpan penilaian esai.");
        return;
      }

      setGradingTarget(null);
      setFeedbackMsg(data.message);
      await loadGrading();
      setTimeout(() => setFeedbackMsg(null), 4000);
    } catch {
      setGradingError("Terjadi kesalahan saat menyimpan nilai esai.");
    } finally {
      setGradingSaving(false);
    }
  }

  if (loading || !exam) {
    return (
      <Card>
        <CardContent className="py-12 text-center text-sm text-slate-500">
          Memuat detail ujian...
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      {/* Breadcrumb & Ringkasan Ujian */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1">
          <Button asChild variant="ghost" size="sm" className="-ml-2 mb-1">
            <Link href="/dosen">
              <ArrowLeft className="h-4 w-4" />
              <span>Kembali ke Dasbor</span>
            </Link>
          </Button>
          <div className="flex flex-wrap items-center gap-2">
            {exam.kodeMk && <Badge variant="outline">{exam.kodeMk}</Badge>}
            <h1 className="text-2xl font-bold text-slate-900">
              {exam.mataKuliah}
            </h1>
          </div>
          <p className="text-xs text-slate-500">
            Jadwal: {formatTanggalIndonesia(exam.waktuMulai)} —{" "}
            {formatTanggalIndonesia(exam.waktuSelesai)} • Durasi:{" "}
            {exam.durasiMenit} menit
          </p>
        </div>

        <div className="flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5">
          <KeyRound className="h-4 w-4 text-blue-700" />
          <span className="text-xs font-medium text-blue-900">Token:</span>
          <code className="rounded bg-white px-2.5 py-0.5 font-mono text-base font-bold tracking-wider text-blue-800 border border-blue-200">
            {exam.token}
          </code>
          <Button
            variant="outline"
            size="sm"
            className="h-7 text-xs ml-1"
            onClick={handleRefreshToken}
          >
            <RefreshCw className="h-3.5 w-3.5" />
            <span>Acak Baru</span>
          </Button>
        </div>
      </div>

      {feedbackMsg && (
        <div className="flex items-center gap-2 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{feedbackMsg}</span>
        </div>
      )}

      <Tabs value={activeTab} onValueChange={setActiveTab}>
        <TabsList className="grid w-full max-w-xl grid-cols-3">
          <TabsTrigger value="soal" className="gap-1.5">
            <ClipboardList className="h-4 w-4" />
            <span>Bank Soal ({exam.questions.length})</span>
          </TabsTrigger>
          <TabsTrigger value="monitoring" className="gap-1.5">
            <Activity className="h-4 w-4" />
            <span>Monitoring ({participants.length})</span>
          </TabsTrigger>
          <TabsTrigger value="penilaian" className="gap-1.5">
            <Award className="h-4 w-4" />
            <span>Penilaian &amp; Rekap</span>
          </TabsTrigger>
        </TabsList>

        {/* TAB 1: BANK SOAL */}
        <TabsContent value="soal" className="space-y-4 mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Daftar Butir Soal
              </h2>
              <p className="text-xs text-slate-500">
                Total bobot seluruh soal saat ini:{" "}
                <strong>
                  {exam.questions.reduce((s, q) => s + q.bobot, 0)} poin
                </strong>
                . Sistem menormalkan nilai akhir ke skala 0–100 secara
                proporsional.
              </p>
            </div>
            <Button onClick={openAddQuestion}>
              <Plus className="h-4 w-4" />
              <span>Tambah Soal</span>
            </Button>
          </div>

          {exam.questions.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center text-sm text-slate-500">
                Belum ada soal pada ujian ini. Klik &ldquo;Tambah Soal&rdquo;
                untuk membuat soal Pilihan Ganda atau Esai.
              </CardContent>
            </Card>
          ) : (
            <div className="space-y-3">
              {exam.questions.map((q, idx) => (
                <Card key={q.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-4">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="inline-flex h-6 items-center rounded-md bg-slate-900 px-2 text-xs font-semibold text-white">
                            Soal #{idx + 1}
                          </span>
                          <Badge
                            variant={
                              q.tipe === "PILIHAN_GANDA" ? "default" : "warning"
                            }
                          >
                            {q.tipe === "PILIHAN_GANDA"
                              ? "Pilihan Ganda"
                              : "Esai"}
                          </Badge>
                          <Badge variant="outline">Bobot: {q.bobot}</Badge>
                        </div>
                        <p className="pt-1 text-sm font-medium text-slate-900 whitespace-pre-line">
                          {q.pertanyaan}
                        </p>
                      </div>
                      <div className="flex items-center gap-1 shrink-0">
                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => openEditQuestion(q)}
                          title="Edit Soal"
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDeleteQuestion(q.id)}
                          title="Hapus Soal"
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>
                  {q.tipe === "PILIHAN_GANDA" && Array.isArray(q.opsi) && (
                    <CardContent className="pt-0">
                      <div className="grid gap-1.5 sm:grid-cols-2">
                        {q.opsi.map((opt) => {
                          const isKey = opt.key === q.kunciJawaban;
                          return (
                            <div
                              key={opt.key}
                              className={`flex items-start gap-2 rounded-lg border px-3 py-2 text-xs ${
                                isKey
                                  ? "border-emerald-300 bg-emerald-50 text-emerald-900 font-medium"
                                  : "border-slate-200 bg-slate-50/70 text-slate-700"
                              }`}
                            >
                              <span className="font-bold">{opt.key}.</span>
                              <span className="flex-1">{opt.text}</span>
                              {isKey && (
                                <Badge variant="success" className="text-[10px]">
                                  Kunci
                                </Badge>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </CardContent>
                  )}
                </Card>
              ))}
            </div>
          )}
        </TabsContent>

        {/* TAB 2: MONITORING UJIAN */}
        <TabsContent value="monitoring" className="space-y-4 mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Pemantauan Ujian Langsung (Live Proctoring)
              </h2>
              <p className="text-xs text-slate-500">
                Data diperbarui otomatis setiap 10 detik. Anda dapat menghentikan
                paksa atau mereset sesi ujian mahasiswa jika terjadi kendala.
              </p>
            </div>
            <Button variant="outline" size="sm" onClick={loadMonitoring}>
              <RefreshCw className="h-4 w-4" />
              <span>Muat Ulang</span>
            </Button>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>NIM</TableHead>
                    <TableHead>Nama Mahasiswa</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead>Progres Soal</TableHead>
                    <TableHead>Pelanggaran</TableHead>
                    <TableHead className="text-right">Tindakan</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {participants.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={6}
                        className="py-10 text-center text-slate-500"
                      >
                        Belum ada mahasiswa yang memulai ujian ini.
                      </TableCell>
                    </TableRow>
                  ) : (
                    participants.map((p) => (
                      <TableRow key={p.attemptId}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {p.nim}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-slate-900">
                            {p.nama}
                          </div>
                          <div className="text-xs text-slate-500">{p.prodi}</div>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              p.status === "SELESAI" ? "success" : "default"
                            }
                          >
                            {p.status === "SELESAI" ? "Selesai" : "Mengerjakan"}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-medium">
                          {p.progresTerjawab}/{p.totalSoal}
                        </TableCell>
                        <TableCell>
                          {p.jumlahPelanggaran > 0 ? (
                            <Badge variant="destructive" className="gap-1">
                              <AlertTriangle className="h-3 w-3" />
                              <span>{p.jumlahPelanggaran}x keluar tab</span>
                            </Badge>
                          ) : (
                            <Badge variant="secondary">0 pelanggaran</Badge>
                          )}
                        </TableCell>
                        <TableCell className="text-right">
                          <div className="flex justify-end gap-2">
                            {p.status === "MENGERJAKAN" && (
                              <Button
                                size="sm"
                                variant="destructive"
                                onClick={() =>
                                  setConfirmAction({
                                    type: "force-submit",
                                    participant: p,
                                  })
                                }
                              >
                                <StopCircle className="h-3.5 w-3.5" />
                                <span>Paksa Selesai</span>
                              </Button>
                            )}
                            <Button
                              size="sm"
                              variant="outline"
                              onClick={() =>
                                setConfirmAction({
                                  type: "reset",
                                  participant: p,
                                })
                              }
                            >
                              <RotateCcw className="h-3.5 w-3.5" />
                              <span>Reset Ujian</span>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* TAB 3: PENILAIAN & REKAP */}
        <TabsContent value="penilaian" className="space-y-4 mt-6">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-slate-900">
                Penilaian &amp; Rekapitulasi Nilai UAS
              </h2>
              <p className="text-xs text-slate-500">
                Soal Pilihan Ganda dinilai secara otomatis. Berikan skor untuk
                jawaban Esai agar Total Nilai dan Grade (A–E) final.
              </p>
            </div>
            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" onClick={loadGrading}>
                <RefreshCw className="h-4 w-4" />
                <span>Segarkan</span>
              </Button>
              <Button asChild variant="success" size="sm">
                <a href={`/api/dosen/exams/${examId}/export`}>
                  <Download className="h-4 w-4" />
                  <span>Ekspor CSV</span>
                </a>
              </Button>
            </div>
          </div>

          <Card>
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>NIM</TableHead>
                    <TableHead>Nama Mahasiswa</TableHead>
                    <TableHead>Nilai PG</TableHead>
                    <TableHead>Nilai Esai</TableHead>
                    <TableHead>Total Nilai</TableHead>
                    <TableHead>Grade</TableHead>
                    <TableHead className="text-right">Penilaian Esai</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {gradingAttempts.length === 0 ? (
                    <TableRow>
                      <TableCell
                        colSpan={7}
                        className="py-10 text-center text-slate-500"
                      >
                        Belum ada data nilai peserta ujian.
                      </TableCell>
                    </TableRow>
                  ) : (
                    gradingAttempts.map((a) => (
                      <TableRow key={a.attemptId}>
                        <TableCell className="font-mono text-xs font-semibold">
                          {a.nim}
                        </TableCell>
                        <TableCell>
                          <div className="font-medium text-slate-900">
                            {a.nama}
                          </div>
                          <div className="text-xs text-slate-500">
                            {a.status === "SELESAI"
                              ? "Sudah Dikumpulkan"
                              : "Masih Mengerjakan"}
                          </div>
                        </TableCell>
                        <TableCell>
                          {a.nilaiPg !== null ? a.nilaiPg.toFixed(2) : "-"}
                        </TableCell>
                        <TableCell>
                          {!hasEssay ? (
                            <span className="text-slate-400">Tidak Ada</span>
                          ) : a.nilaiEsai !== null ? (
                            a.nilaiEsai.toFixed(2)
                          ) : (
                            <Badge variant="warning">Belum Dinilai</Badge>
                          )}
                        </TableCell>
                        <TableCell className="font-bold text-slate-900">
                          {a.totalNilai !== null
                            ? a.totalNilai.toFixed(2)
                            : "-"}
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant={
                              a.grade === "A" || a.grade === "B"
                                ? "success"
                                : a.grade === "C"
                                ? "warning"
                                : a.grade === "-"
                                ? "secondary"
                                : "destructive"
                            }
                          >
                            {a.grade}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          {hasEssay ? (
                            <Button
                              size="sm"
                              variant={
                                a.esaiSudahDinilai ? "outline" : "default"
                              }
                              onClick={() => openEssayModal(a)}
                            >
                              <Edit3 className="h-3.5 w-3.5" />
                              <span>
                                {a.esaiSudahDinilai
                                  ? "Ubah Nilai Esai"
                                  : "Nilai Esai"}
                              </span>
                            </Button>
                          ) : (
                            <span className="text-xs text-slate-400">
                              Otomatis PG
                            </span>
                          )}
                        </TableCell>
                      </TableRow>
                    ))
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Modal Tambah / Edit Soal */}
      <Dialog open={qModalOpen} onOpenChange={setQModalOpen}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingQId ? "Ubah Butir Soal" : "Tambah Soal Baru"}
            </DialogTitle>
            <DialogDescription>
              Pilih jenis soal (Pilihan Ganda atau Esai) dan tentukan bobot
              penilaiannya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveQuestion} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label>Tipe Soal</Label>
                <Select
                  value={qTipe}
                  onValueChange={(val) =>
                    setQTipe(val as "PILIHAN_GANDA" | "ESAI")
                  }
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="PILIHAN_GANDA">Pilihan Ganda</SelectItem>
                    <SelectItem value="ESAI">Esai (Uraian)</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="qBobot">Bobot Nilai Soal</Label>
                <Input
                  id="qBobot"
                  type="number"
                  step="0.5"
                  min={0.5}
                  value={qBobot}
                  onChange={(e) => setQBobot(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qPertanyaan">Pertanyaan</Label>
              <Textarea
                id="qPertanyaan"
                rows={4}
                placeholder="Tuliskan naskah pertanyaan ujian secara jelas..."
                value={qPertanyaan}
                onChange={(e) => setQPertanyaan(e.target.value)}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="qGambarUrl">
                URL Gambar Pendukung (Opsional)
              </Label>
              <Input
                id="qGambarUrl"
                type="url"
                placeholder="https://contoh.ac.id/diagram.png"
                value={qGambarUrl}
                onChange={(e) => setQGambarUrl(e.target.value)}
              />
            </div>

            {qTipe === "PILIHAN_GANDA" && (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-4">
                <div className="flex items-center justify-between">
                  <Label className="font-semibold text-slate-800">
                    Opsi Jawaban &amp; Kunci
                  </Label>
                  <div className="flex items-center gap-2">
                    <Label htmlFor="fiveOps" className="text-xs text-slate-600">
                      Gunakan 5 Opsi (A–E)
                    </Label>
                    <Switch
                      id="fiveOps"
                      checked={qUseFiveOptions}
                      onCheckedChange={setQUseFiveOptions}
                    />
                  </div>
                </div>

                {(qUseFiveOptions ? qOpsi : qOpsi.slice(0, 4)).map(
                  (opt, index) => (
                    <div key={opt.key} className="flex items-center gap-2">
                      <span className="w-7 text-center font-bold text-slate-700">
                        {opt.key}.
                      </span>
                      <Input
                        placeholder={`Teks pilihan ${opt.key}`}
                        value={opt.text}
                        onChange={(e) => {
                          const next = [...qOpsi];
                          next[index] = { ...opt, text: e.target.value };
                          setQOpsi(next);
                        }}
                        required
                      />
                    </div>
                  )
                )}

                <div className="pt-2 space-y-1.5">
                  <Label>Kunci Jawaban Benar</Label>
                  <Select value={qKunci} onValueChange={setQKunci}>
                    <SelectTrigger className="w-44 bg-white">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {(qUseFiveOptions
                        ? ["A", "B", "C", "D", "E"]
                        : ["A", "B", "C", "D"]
                      ).map((key) => (
                        <SelectItem key={key} value={key}>
                          Opsi {key}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
            )}

            {qError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {qError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setQModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={qSaving}>
                {qSaving ? "Menyimpan..." : "Simpan Soal"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Monitoring */}
      <Dialog
        open={Boolean(confirmAction)}
        onOpenChange={(open) => !open && setConfirmAction(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              {confirmAction?.type === "force-submit"
                ? "Konfirmasi Paksa Selesai Ujian"
                : "Konfirmasi Reset Sesi Ujian"}
            </DialogTitle>
            <DialogDescription>
              {confirmAction?.type === "force-submit" ? (
                <>
                  Apakah Anda yakin ingin menghentikan paksa ujian mahasiswa{" "}
                  <strong className="text-slate-900">
                    {confirmAction?.participant.nama}
                  </strong>{" "}
                  ({confirmAction?.participant.nim})? Jawaban yang tersimpan
                  akan langsung dikumpulkan dan dinilai.
                </>
              ) : (
                <>
                  Apakah Anda yakin ingin mereset sesi ujian mahasiswa{" "}
                  <strong className="text-slate-900">
                    {confirmAction?.participant.nama}
                  </strong>{" "}
                  ({confirmAction?.participant.nim})? Seluruh jawaban dan log
                  pelanggaran sebelumnya akan dihapus agar mahasiswa dapat
                  mengulang ujian dari awal.
                </>
              )}
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmAction(null)}
              disabled={actionBusy}
            >
              Batal
            </Button>
            <Button
              variant={
                confirmAction?.type === "force-submit"
                  ? "destructive"
                  : "default"
              }
              onClick={handleMonitoringAction}
              disabled={actionBusy}
            >
              {actionBusy ? "Memproses..." : "Ya, Lanjutkan"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Penilaian Esai */}
      <Dialog
        open={Boolean(gradingTarget)}
        onOpenChange={(open) => !open && setGradingTarget(null)}
      >
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Penilaian Jawaban Esai — {gradingTarget?.nama}
            </DialogTitle>
            <DialogDescription>
              NIM: {gradingTarget?.nim} • Masukkan skor untuk setiap butir soal
              esai sesuai bobot maksimalnya.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveEssayGrades} className="space-y-5">
            {gradingTarget?.essayAnswers.map((item) => {
              const entry = essayScores[item.questionId] ?? {
                nilai: "",
                catatan: "",
              };
              return (
                <Card key={item.questionId} className="border-slate-200">
                  <CardHeader className="pb-2">
                    <div className="flex items-center justify-between">
                      <CardTitle className="text-sm">
                        Soal #{item.urutan}
                      </CardTitle>
                      <Badge variant="outline">
                        Bobot Maksimal: {item.bobot}
                      </Badge>
                    </div>
                    <CardDescription className="text-slate-700 whitespace-pre-line">
                      {item.pertanyaan}
                    </CardDescription>
                  </CardHeader>
                  <CardContent className="space-y-3">
                    <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 text-sm text-slate-800 whitespace-pre-line">
                      {item.jawaban ? (
                        item.jawaban
                      ) : (
                        <span className="italic text-slate-400">
                          (Mahasiswa tidak mengisi jawaban untuk soal ini)
                        </span>
                      )}
                    </div>

                    <div className="grid gap-3 sm:grid-cols-3">
                      <div className="space-y-1">
                        <Label htmlFor={`score-${item.questionId}`}>
                          Skor (0 – {item.bobot})
                        </Label>
                        <Input
                          id={`score-${item.questionId}`}
                          type="number"
                          step="0.5"
                          min={0}
                          max={item.bobot}
                          value={entry.nilai}
                          onChange={(e) =>
                            setEssayScores((prev) => ({
                              ...prev,
                              [item.questionId]: {
                                ...entry,
                                nilai: e.target.value,
                              },
                            }))
                          }
                          required
                        />
                      </div>
                      <div className="sm:col-span-2 space-y-1">
                        <Label htmlFor={`note-${item.questionId}`}>
                          Catatan Dosen (Opsional)
                        </Label>
                        <Input
                          id={`note-${item.questionId}`}
                          placeholder="Masukan singkat untuk jawaban ini..."
                          value={entry.catatan}
                          onChange={(e) =>
                            setEssayScores((prev) => ({
                              ...prev,
                              [item.questionId]: {
                                ...entry,
                                catatan: e.target.value,
                              },
                            }))
                          }
                        />
                      </div>
                    </div>
                  </CardContent>
                </Card>
              );
            })}

            {gradingError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {gradingError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setGradingTarget(null)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={gradingSaving}>
                {gradingSaving ? "Menyimpan..." : "Simpan Nilai Esai"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
