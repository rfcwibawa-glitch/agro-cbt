"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flag,
  LayoutGrid,
  Maximize2,
  Save,
  Send,
  ShieldAlert,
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
import { Textarea } from "@/components/ui/textarea";
import { formatTanggalIndonesia } from "@/lib/utils";

interface OptionItem {
  key: string;
  text: string;
}

interface ExamQuestion {
  id: string;
  nomor: number;
  tipe: "PILIHAN_GANDA" | "ESAI";
  pertanyaan: string;
  gambarUrl: string | null;
  opsi: OptionItem[];
}

interface AnswerState {
  jawaban: string;
  raguRagu: boolean;
}

interface ExamSessionData {
  attemptId: string;
  status: "MENGERJAKAN" | "SELESAI";
  sisaDetik: number;
  jumlahPelanggaran: number;
  mulaiPada: string;
  selesaiPada: string | null;
  exam: {
    id: string;
    mataKuliah: string;
    kodeMk: string | null;
    durasiMenit: number;
    tampilkanNilai: boolean;
  };
  questions: ExamQuestion[];
  answers: Record<string, AnswerState>;
  summary: {
    totalSoal: number;
    totalDijawab: number;
    totalRagu: number;
    totalBelumDijawab: number;
    nilaiPg: number | null;
    nilaiEsai: number | null;
    totalNilai: number | null;
    esaiSudahDinilai: boolean;
    grade: string | null;
  };
}

function formatCountdown(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
}

const OPTION_LETTERS = ["A", "B", "C", "D", "E"];

export function ExamInterfaceClient({ examId }: { examId: string }) {
  const router = useRouter();
  const [sessionData, setSessionData] = useState<ExamSessionData | null>(null);
  const [answers, setAnswers] = useState<Record<string, AnswerState>>({});
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sisaDetik, setSisaDetik] = useState<number>(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [saveStatus, setSaveStatus] = useState<
    "idle" | "saving" | "saved" | "error"
  >("idle");
  const [isFullscreen, setIsFullscreen] = useState(true);
  const [fullscreenModalOpen, setFullscreenModalOpen] = useState(false);
  const [confirmSubmitOpen, setConfirmSubmitOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  // Anti-cheat warning modal
  const [violationModalOpen, setViolationModalOpen] = useState(false);
  const [violationCount, setViolationCount] = useState(0);

  const essayDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastViolationAtRef = useRef<number>(0);
  const autoSubmittedRef = useRef<boolean>(false);
  const isFinishedRef = useRef<boolean>(false);

  const loadSession = useCallback(async () => {
    try {
      const res = await fetch(`/api/mahasiswa/exams/${examId}/session`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        if (res.status === 404) {
          router.replace("/mahasiswa");
          return;
        }
        setError(data.error || "Gagal memuat sesi ujian.");
        return;
      }
      setSessionData(data);
      setAnswers(data.answers || {});
      setSisaDetik(data.sisaDetik);
      setViolationCount(data.jumlahPelanggaran || 0);
      isFinishedRef.current = data.status === "SELESAI";

      if (data.status === "MENGERJAKAN" && !document.fullscreenElement) {
        setIsFullscreen(false);
        setFullscreenModalOpen(true);
      }
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, [examId, router]);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadSession();
    });
    return () => {
      active = false;
    };
  }, [loadSession]);

  const persistAnswer = useCallback(
    async (
      questionId: string,
      payload: { jawaban?: string; raguRagu?: boolean }
    ) => {
      if (isFinishedRef.current) return;
      setSaveStatus("saving");
      try {
        const res = await fetch(`/api/mahasiswa/exams/${examId}/answer`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ questionId, ...payload }),
        });
        if (res.ok) {
          setSaveStatus("saved");
        } else {
          setSaveStatus("error");
        }
      } catch {
        setSaveStatus("error");
      }
    },
    [examId]
  );

  const handleSubmitExam = useCallback(async () => {
    if (submitting || isFinishedRef.current) return;
    setSubmitting(true);
    isFinishedRef.current = true;

    try {
      if (essayDebounceRef.current) {
        clearTimeout(essayDebounceRef.current);
      }

      const res = await fetch(`/api/mahasiswa/exams/${examId}/submit`, {
        method: "POST",
      });
      if (res.ok) {
        if (document.fullscreenElement) {
          await document.exitFullscreen().catch(() => {});
        }
        setConfirmSubmitOpen(false);
        await loadSession();
      } else {
        isFinishedRef.current = false;
      }
    } finally {
      setSubmitting(false);
    }
  }, [examId, loadSession, submitting]);

  // Countdown timer
  useEffect(() => {
    if (!sessionData || sessionData.status !== "MENGERJAKAN") return;

    const timer = setInterval(() => {
      setSisaDetik((prev) => {
        if (prev <= 1) {
          clearInterval(timer);
          if (!autoSubmittedRef.current) {
            autoSubmittedRef.current = true;
            handleSubmitExam();
          }
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, [sessionData, handleSubmitExam]);

  // Pantau status fullscreen
  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener("fullscreenchange", onFullscreenChange);
    return () =>
      document.removeEventListener("fullscreenchange", onFullscreenChange);
  }, []);

  // Anti-cheat: deteksi pindah tab (visibilitychange) & keluar fokus jendela (window.blur)
  useEffect(() => {
    if (!sessionData || sessionData.status !== "MENGERJAKAN") return;
    const mountedAt = Date.now();

    const reportViolation = async (jenis: string) => {
      if (isFinishedRef.current) return;
      const now = Date.now();
      // Abaikan event fokus sesaat setelah halaman baru dimuat/direload
      if (now - mountedAt < 1500) return;
      // Cegah duplikasi pencatatan saat visibilitychange & blur aktif bersamaan
      if (now - lastViolationAtRef.current < 1500) return;
      lastViolationAtRef.current = now;

      try {
        const res = await fetch(`/api/mahasiswa/exams/${examId}/violation`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            jenis,
            keterangan:
              jenis === "VISIBILITY_CHANGE"
                ? "Mahasiswa berpindah tab atau meminimalkan jendela peramban."
                : "Jendela ujian kehilangan fokus (berpindah ke aplikasi lain).",
          }),
        });
        const data = await res.json();
        if (res.ok && typeof data.jumlahPelanggaran === "number") {
          setViolationCount(data.jumlahPelanggaran);
          setViolationModalOpen(true);
        }
      } catch {
        // Tetap tampilkan peringatan lokal meski jaringan terputus sementara
        setViolationCount((c) => c + 1);
        setViolationModalOpen(true);
      }
    };

    const handleVisibilityChange = () => {
      if (document.hidden) {
        reportViolation("VISIBILITY_CHANGE");
      }
    };

    const handleWindowBlur = () => {
      reportViolation("WINDOW_BLUR");
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("blur", handleWindowBlur);

    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("blur", handleWindowBlur);
    };
  }, [examId, sessionData]);

  async function requestFullscreenMode() {
    try {
      if (document.documentElement.requestFullscreen) {
        await document.documentElement.requestFullscreen();
        setIsFullscreen(true);
      }
    } catch {
      // Abaikan jika diblokir
    } finally {
      setFullscreenModalOpen(false);
    }
  }

  const questions = useMemo(
    () => sessionData?.questions ?? [],
    [sessionData?.questions]
  );
  const activeQuestion = questions[currentIndex];
  const activeAnswer = activeQuestion
    ? answers[activeQuestion.id] ?? { jawaban: "", raguRagu: false }
    : { jawaban: "", raguRagu: false };

  const counts = useMemo(() => {
    let dijawab = 0;
    let ragu = 0;
    let belum = 0;

    for (const q of questions) {
      const ans = answers[q.id];
      const hasAnswer = Boolean(ans?.jawaban && ans.jawaban.trim() !== "");
      if (ans?.raguRagu) {
        ragu += 1;
      } else if (hasAnswer) {
        dijawab += 1;
      } else {
        belum += 1;
      }
    }
    return { dijawab, ragu, belum };
  }, [questions, answers]);

  function handleSelectOption(questionId: string, optionKey: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        jawaban: optionKey,
        raguRagu: prev[questionId]?.raguRagu ?? false,
      },
    }));
    persistAnswer(questionId, { jawaban: optionKey });
  }

  function handleEssayChange(questionId: string, value: string) {
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        jawaban: value,
        raguRagu: prev[questionId]?.raguRagu ?? false,
      },
    }));

    if (essayDebounceRef.current) {
      clearTimeout(essayDebounceRef.current);
    }
    essayDebounceRef.current = setTimeout(() => {
      persistAnswer(questionId, { jawaban: value });
    }, 600);
  }

  function handleToggleRagu(questionId: string) {
    const nextRagu = !(answers[questionId]?.raguRagu ?? false);
    setAnswers((prev) => ({
      ...prev,
      [questionId]: {
        jawaban: prev[questionId]?.jawaban ?? "",
        raguRagu: nextRagu,
      },
    }));
    persistAnswer(questionId, { raguRagu: nextRagu });
  }

  function navigateTo(targetIndex: number) {
    if (
      activeQuestion?.tipe === "ESAI" &&
      essayDebounceRef.current &&
      answers[activeQuestion.id]
    ) {
      clearTimeout(essayDebounceRef.current);
      essayDebounceRef.current = null;
      persistAnswer(activeQuestion.id, {
        jawaban: answers[activeQuestion.id].jawaban,
      });
    }
    setCurrentIndex(targetIndex);
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md">
          <CardContent className="py-12 text-center text-sm text-slate-600">
            Mempersiapkan lembar ujian Anda...
          </CardContent>
        </Card>
      </div>
    );
  }

  if (error || !sessionData) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4">
        <Card className="w-full max-w-md">
          <CardHeader>
            <CardTitle>Gagal Membuka Ujian</CardTitle>
            <CardDescription>
              {error ?? "Sesi ujian tidak ditemukan."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Button onClick={() => router.push("/mahasiswa")} className="w-full">
              Kembali ke Dasbor
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  // TAMPILAN RINGKASAN SETELAH SELESAI UJIAN
  if (sessionData.status === "SELESAI") {
    const { summary, exam } = sessionData;
    return (
      <div className="min-h-screen bg-slate-50 flex items-center justify-center px-4 py-10">
        <Card className="w-full max-w-2xl shadow-lg">
          <CardHeader className="text-center border-b border-slate-100 pb-6">
            <div className="mx-auto mb-3 flex h-14 w-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <CardTitle className="text-2xl">
              Ujian Akhir Semester Telah Dikumpulkan
            </CardTitle>
            <CardDescription>
              {exam.kodeMk ? `${exam.kodeMk} — ` : ""}
              {exam.mataKuliah}
            </CardDescription>
          </CardHeader>

          <CardContent className="space-y-6 pt-6">
            <div className="grid gap-3 sm:grid-cols-2 rounded-xl bg-slate-50 p-4 text-sm">
              <div>
                <p className="text-xs text-slate-500">Waktu Selesai</p>
                <p className="font-semibold text-slate-900">
                  {sessionData.selesaiPada
                    ? formatTanggalIndonesia(sessionData.selesaiPada)
                    : "-"}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Progres Pengerjaan</p>
                <p className="font-semibold text-slate-900">
                  {summary.totalDijawab} dari {summary.totalSoal} soal dijawab
                </p>
              </div>
            </div>

            {exam.tampilkanNilai ? (
              <div className="space-y-4">
                <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                  <Award className="h-4 w-4 text-blue-700" />
                  <span>Hasil Evaluasi Sementara / Akhir</span>
                </h3>
                <div className="grid gap-3 sm:grid-cols-4">
                  <div className="rounded-xl border border-slate-200 p-3.5 text-center">
                    <p className="text-xs text-slate-500">Nilai PG</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {summary.nilaiPg !== null
                        ? summary.nilaiPg.toFixed(1)
                        : "-"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-slate-200 p-3.5 text-center">
                    <p className="text-xs text-slate-500">Nilai Esai</p>
                    <p className="mt-1 text-xl font-bold text-slate-900">
                      {summary.nilaiEsai !== null
                        ? summary.nilaiEsai.toFixed(1)
                        : summary.esaiSudahDinilai
                        ? "-"
                        : "Proses"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-blue-200 bg-blue-50 p-3.5 text-center">
                    <p className="text-xs text-blue-700 font-medium">
                      Total Nilai
                    </p>
                    <p className="mt-1 text-xl font-bold text-blue-900">
                      {summary.totalNilai !== null
                        ? summary.totalNilai.toFixed(1)
                        : "-"}
                    </p>
                  </div>
                  <div className="rounded-xl border border-emerald-200 bg-emerald-50 p-3.5 text-center">
                    <p className="text-xs text-emerald-700 font-medium">
                      Grade
                    </p>
                    <p className="mt-1 text-xl font-bold text-emerald-900">
                      {summary.grade ?? "-"}
                    </p>
                  </div>
                </div>

                {!summary.esaiSudahDinilai && (
                  <p className="rounded-lg border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-900">
                    Catatan: Ujian ini memuat soal Esai. Total Nilai dan Grade
                    akan diperbarui setelah dosen selesai memeriksa jawaban
                    esai Anda.
                  </p>
                )}
              </div>
            ) : (
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4 text-sm text-blue-900">
                Terima kasih telah mengikuti ujian dengan tertib. Nilai akhir
                untuk mata kuliah ini akan diumumkan langsung oleh dosen
                pengampu setelah seluruh proses evaluasi selesai.
              </div>
            )}

            <Button
              className="w-full h-11"
              onClick={() => router.push("/mahasiswa")}
            >
              Kembali ke Dasbor Mahasiswa
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isCriticalTime = sisaDetik < 300;

  // TAMPILAN UJIAN AKTIF (HIGH-PRIORITY DISTRACTION-FREE CBT UI)
  return (
    <div
      className="min-h-screen flex flex-col bg-slate-100 select-none"
      onContextMenu={(e) => e.preventDefault()}
      onCopy={(e) => e.preventDefault()}
      onCut={(e) => e.preventDefault()}
      onPaste={(e) => e.preventDefault()}
    >
      {/* Header Ujian */}
      <header className="sticky top-0 z-30 border-b border-slate-200 bg-white shadow-xs">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div className="space-y-0.5">
            <div className="flex items-center gap-2">
              {sessionData.exam.kodeMk && (
                <Badge variant="outline">{sessionData.exam.kodeMk}</Badge>
              )}
              <h1 className="text-base font-bold text-slate-900 sm:text-lg">
                {sessionData.exam.mataKuliah}
              </h1>
            </div>
            <div className="flex items-center gap-3 text-xs text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Save className="h-3.5 w-3.5" />
                {saveStatus === "saving"
                  ? "Menyimpan jawaban..."
                  : saveStatus === "error"
                  ? "Gagal menyimpan, periksa koneksi"
                  : "Jawaban tersimpan otomatis"}
              </span>
              {!isFullscreen && (
                <button
                  type="button"
                  onClick={requestFullscreenMode}
                  className="inline-flex items-center gap-1 font-medium text-blue-700 hover:underline cursor-pointer"
                >
                  <Maximize2 className="h-3.5 w-3.5" />
                  <span>Aktifkan Layar Penuh</span>
                </button>
              )}
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div
              className={`flex items-center gap-2 rounded-xl border px-3.5 py-2 font-mono text-sm font-bold transition-colors ${
                isCriticalTime
                  ? "border-red-300 bg-red-50 text-red-700 animate-pulse"
                  : "border-slate-200 bg-slate-50 text-slate-800"
              }`}
            >
              <Clock className="h-4 w-4 shrink-0" />
              <span>Sisa Waktu: {formatCountdown(sisaDetik)}</span>
            </div>

            <Button
              variant="destructive"
              onClick={() => setConfirmSubmitOpen(true)}
            >
              <Send className="h-4 w-4" />
              <span>Selesai Ujian</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Area Utama Ujian + Navigasi Soal */}
      <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 sm:px-6 lg:px-8">
        <div className="grid gap-6 lg:grid-cols-12 items-start">
          {/* Kolom Kiri: Area Soal */}
          <div className="lg:col-span-8 space-y-5">
            {activeQuestion && (
              <Card className="border-slate-200 shadow-sm">
                <CardHeader className="border-b border-slate-100 pb-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex h-7 items-center rounded-lg bg-blue-700 px-3 text-xs font-bold text-white">
                        Soal No. {currentIndex + 1} dari {questions.length}
                      </span>
                      <Badge
                        variant={
                          activeQuestion.tipe === "PILIHAN_GANDA"
                            ? "secondary"
                            : "warning"
                        }
                      >
                        {activeQuestion.tipe === "PILIHAN_GANDA"
                          ? "Pilihan Ganda"
                          : "Esai"}
                      </Badge>
                    </div>
                    {activeAnswer.raguRagu && (
                      <Badge variant="warning" className="gap-1">
                        <Flag className="h-3 w-3" />
                        <span>Ditandai Ragu-ragu</span>
                      </Badge>
                    )}
                  </div>
                </CardHeader>

                <CardContent className="space-y-6 pt-6">
                  <div className="text-base leading-relaxed text-slate-900 whitespace-pre-line">
                    {activeQuestion.pertanyaan}
                  </div>

                  {activeQuestion.gambarUrl && (
                    <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-50 p-2">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img
                        src={activeQuestion.gambarUrl}
                        alt={`Ilustrasi Soal ${currentIndex + 1}`}
                        className="max-h-80 w-auto mx-auto rounded-lg object-contain"
                      />
                    </div>
                  )}

                  {activeQuestion.tipe === "PILIHAN_GANDA" ? (
                    <div className="space-y-2.5" role="radiogroup">
                      {activeQuestion.opsi.map((opt, idx) => {
                        const isSelected = activeAnswer.jawaban === opt.key;
                        const displayLetter = OPTION_LETTERS[idx] ?? opt.key;
                        return (
                          <button
                            key={opt.key}
                            type="button"
                            role="radio"
                            aria-checked={isSelected}
                            onClick={() =>
                              handleSelectOption(activeQuestion.id, opt.key)
                            }
                            className={`w-full flex items-start gap-3.5 rounded-xl border p-4 text-left transition-all cursor-pointer ${
                              isSelected
                                ? "border-blue-600 bg-blue-50/80 ring-1 ring-blue-600"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <span
                              className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-full border text-xs font-bold transition-colors ${
                                isSelected
                                  ? "border-blue-700 bg-blue-700 text-white"
                                  : "border-slate-300 bg-slate-50 text-slate-700"
                              }`}
                            >
                              {displayLetter}
                            </span>
                            <span className="pt-0.5 text-sm leading-relaxed text-slate-800">
                              {opt.text}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <label
                        htmlFor={`essay-${activeQuestion.id}`}
                        className="text-xs font-semibold uppercase tracking-wide text-slate-500"
                      >
                        Lembar Jawaban Esai
                      </label>
                      <Textarea
                        id={`essay-${activeQuestion.id}`}
                        rows={8}
                        className="select-text text-sm leading-relaxed"
                        placeholder="Tuliskan jawaban esai Anda di sini... (tersimpan otomatis)"
                        value={activeAnswer.jawaban}
                        onChange={(e) =>
                          handleEssayChange(activeQuestion.id, e.target.value)
                        }
                        onBlur={() =>
                          persistAnswer(activeQuestion.id, {
                            jawaban: activeAnswer.jawaban,
                          })
                        }
                      />
                    </div>
                  )}

                  {/* Kontrol Navigasi Bawah */}
                  <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-5">
                    <Button
                      type="button"
                      variant="outline"
                      disabled={currentIndex === 0}
                      onClick={() => navigateTo(currentIndex - 1)}
                    >
                      <ArrowLeft className="h-4 w-4" />
                      <span>Sebelumnya</span>
                    </Button>

                    <Button
                      type="button"
                      variant={activeAnswer.raguRagu ? "warning" : "outline"}
                      onClick={() => handleToggleRagu(activeQuestion.id)}
                    >
                      <Flag className="h-4 w-4" />
                      <span>
                        {activeAnswer.raguRagu
                          ? "Hapus Tanda Ragu"
                          : "Ragu-ragu"}
                      </span>
                    </Button>

                    {currentIndex < questions.length - 1 ? (
                      <Button
                        type="button"
                        onClick={() => navigateTo(currentIndex + 1)}
                      >
                        <span>Selanjutnya</span>
                        <ArrowRight className="h-4 w-4" />
                      </Button>
                    ) : (
                      <Button
                        type="button"
                        variant="success"
                        onClick={() => setConfirmSubmitOpen(true)}
                      >
                        <Send className="h-4 w-4" />
                        <span>Selesai Ujian</span>
                      </Button>
                    )}
                  </div>
                </CardContent>
              </Card>
            )}
          </div>

          {/* Sidebar Kanan: Navigasi Soal */}
          <aside className="lg:col-span-4 space-y-4 lg:sticky lg:top-24">
            <Card className="border-slate-200 shadow-sm">
              <CardHeader className="pb-3">
                <CardTitle className="text-base flex items-center gap-2">
                  <LayoutGrid className="h-4 w-4 text-blue-700" />
                  <span>Navigasi Soal</span>
                </CardTitle>
                <CardDescription className="text-xs">
                  Klik nomor soal untuk berpindah secara langsung.
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-5">
                <div className="grid grid-cols-5 gap-2">
                  {questions.map((q, idx) => {
                    const ans = answers[q.id];
                    const hasAnswer = Boolean(
                      ans?.jawaban && ans.jawaban.trim() !== ""
                    );
                    const isFlagged = Boolean(ans?.raguRagu);
                    const isCurrent = idx === currentIndex;

                    let colorClass =
                      "bg-slate-100 text-slate-700 border-slate-300 hover:bg-slate-200";
                    if (isFlagged) {
                      colorClass =
                        "bg-amber-400 text-slate-950 border-amber-500 hover:bg-amber-500";
                    } else if (hasAnswer) {
                      colorClass =
                        "bg-emerald-600 text-white border-emerald-600 hover:bg-emerald-700";
                    }

                    const activeBorder = isCurrent
                      ? "ring-2 ring-blue-600 ring-offset-2 border-blue-700"
                      : "";

                    return (
                      <button
                        key={q.id}
                        type="button"
                        onClick={() => navigateTo(idx)}
                        className={`h-10 rounded-lg border text-sm font-bold transition-all cursor-pointer ${colorClass} ${activeBorder}`}
                      >
                        {idx + 1}
                      </button>
                    );
                  })}
                </div>

                {/* Legenda Warna */}
                <div className="space-y-2 border-t border-slate-100 pt-4 text-xs text-slate-600">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded bg-emerald-600 inline-block" />
                      Sudah dijawab
                    </span>
                    <strong className="text-slate-900">{counts.dijawab}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded bg-amber-400 inline-block" />
                      Ragu-ragu
                    </span>
                    <strong className="text-slate-900">{counts.ragu}</strong>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2">
                      <span className="h-3.5 w-3.5 rounded bg-slate-200 border border-slate-300 inline-block" />
                      Belum dijawab
                    </span>
                    <strong className="text-slate-900">{counts.belum}</strong>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <span className="h-3.5 w-3.5 rounded border-2 border-blue-600 inline-block" />
                    <span>Soal yang sedang aktif</span>
                  </div>
                </div>

                {violationCount > 0 && (
                  <div className="flex items-center gap-2 rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                    <ShieldAlert className="h-4 w-4 shrink-0" />
                    <span>
                      Tercatat <strong>{violationCount}</strong> peringatan
                      meninggalkan halaman.
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>
          </aside>
        </div>
      </main>

      {/* Modal Fullscreen Prompt */}
      <Dialog open={fullscreenModalOpen} onOpenChange={setFullscreenModalOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Maximize2 className="h-5 w-5 text-blue-700" />
              <span>Aktifkan Mode Layar Penuh</span>
            </DialogTitle>
            <DialogDescription>
              Demi menjaga ketertiban dan fokus selama Ujian Akhir Semester,
              Anda disarankan mengaktifkan mode layar penuh (Fullscreen).
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setFullscreenModalOpen(false)}
            >
              Nanti Saja
            </Button>
            <Button onClick={requestFullscreenMode}>
              <Maximize2 className="h-4 w-4" />
              <span>Aktifkan Layar Penuh</span>
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Peringatan Anti-Cheat */}
      <Dialog open={violationModalOpen} onOpenChange={setViolationModalOpen}>
        <DialogContent className="max-w-md border-red-200">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-red-700">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <span>Peringatan Pengawasan Ujian</span>
            </DialogTitle>
            <DialogDescription className="pt-2 text-sm font-medium text-slate-800">
              Peringatan: Anda terdeteksi meninggalkan halaman ujian! Pelanggaran
              ke-{violationCount} dari 3
              {violationCount > 3 &&
                " (Melebihi batas peringatan — aktivitas ini tercatat untuk dosen pengawas)"}
              .
            </DialogDescription>
          </DialogHeader>
          <div className="rounded-lg bg-red-50 p-3 text-xs text-red-800">
            Harap tetap berada di halaman ujian hingga seluruh soal selesai
            dikumpulkan. Setiap perpindahan tab atau jendela dicatat secara
            otomatis ke basis data.
          </div>
          <DialogFooter>
            <Button
              variant="destructive"
              onClick={() => setViolationModalOpen(false)}
            >
              Saya Mengerti &amp; Kembali Ujian
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Pengumpulan Ujian */}
      <Dialog open={confirmSubmitOpen} onOpenChange={setConfirmSubmitOpen}>
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle>Konfirmasi Pengumpulan Ujian</DialogTitle>
            <DialogDescription>
              Periksa kembali ringkasan jawaban Anda sebelum mengakhiri ujian
              ini secara permanen.
            </DialogDescription>
          </DialogHeader>

          <div className="grid grid-cols-3 gap-2.5 py-2 text-center">
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3">
              <p className="text-xs text-emerald-700">Dijawab</p>
              <p className="text-xl font-bold text-emerald-900">
                {counts.dijawab}
              </p>
            </div>
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3">
              <p className="text-xs text-amber-700">Ragu-ragu</p>
              <p className="text-xl font-bold text-amber-900">{counts.ragu}</p>
            </div>
            <div className="rounded-lg border border-slate-200 bg-slate-100 p-3">
              <p className="text-xs text-slate-600">Kosong</p>
              <p className="text-xl font-bold text-slate-900">{counts.belum}</p>
            </div>
          </div>

          {(counts.belum > 0 || counts.ragu > 0) && (
            <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Masih terdapat soal yang belum dijawab atau ditandai ragu-ragu.
              Pastikan Anda sudah yakin sebelum mengumpulkan.
            </div>
          )}

          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setConfirmSubmitOpen(false)}
              disabled={submitting}
            >
              Kembali Periksa
            </Button>
            <Button
              variant="destructive"
              onClick={handleSubmitExam}
              disabled={submitting}
            >
              {submitting ? "Mengumpulkan..." : "Ya, Kumpulkan Ujian"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
