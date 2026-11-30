"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import {
  Award,
  BookOpen,
  CalendarClock,
  CheckCircle2,
  Clock,
  GraduationCap,
  KeyRound,
  PlayCircle,
  RefreshCw,
  ShieldAlert,
  User,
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
import { formatTanggalIndonesia } from "@/lib/utils";

interface MahasiswaProfile {
  nama: string;
  nim: string;
  prodi: string;
}

interface StudentExam {
  id: string;
  mataKuliah: string;
  kodeMk: string | null;
  deskripsi: string | null;
  durasiMenit: number;
  waktuMulai: string;
  waktuSelesai: string;
  jumlahSoal: number;
  tampilkanNilai: boolean;
  statusUjian: "Belum Mulai" | "Berlangsung" | "Selesai";
  attempt: {
    id: string;
    status: "MENGERJAKAN" | "SELESAI";
    mulaiPada: string;
    selesaiPada: string | null;
    totalNilai: number | null;
    nilaiPg: number | null;
    nilaiEsai: number | null;
    esaiSudahDinilai: boolean;
    grade: string | null;
  } | null;
}

export function MahasiswaDashboardClient() {
  const router = useRouter();
  const [profile, setProfile] = useState<MahasiswaProfile | null>(null);
  const [exams, setExams] = useState<StudentExam[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Verifikasi Token
  const [selectedExam, setSelectedExam] = useState<StudentExam | null>(null);
  const [tokenInput, setTokenInput] = useState("");
  const [tokenError, setTokenError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);

  const loadExams = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/mahasiswa/exams", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat daftar ujian.");
        return;
      }
      setProfile(data.mahasiswa);
      setExams(data.exams);
    } catch {
      setError("Tidak dapat terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadExams();
    });
    return () => {
      active = false;
    };
  }, [loadExams]);

  function openTokenModal(exam: StudentExam) {
    if (exam.attempt?.status === "MENGERJAKAN") {
      router.push(`/ujian/${exam.id}`);
      return;
    }
    setSelectedExam(exam);
    setTokenInput("");
    setTokenError(null);
  }

  async function handleStartExam(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedExam) return;
    setTokenError(null);
    setStarting(true);

    try {
      const res = await fetch(`/api/mahasiswa/exams/${selectedExam.id}/start`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: tokenInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setTokenError(data.error || "Token ujian tidak valid.");
        return;
      }

      const targetExamId = selectedExam.id;
      setSelectedExam(null);
      router.push(`/ujian/${targetExamId}`);
      router.refresh();
    } catch {
      setTokenError("Terjadi kesalahan saat memverifikasi token.");
    } finally {
      setStarting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Kartu Profil Mahasiswa */}
      <Card className="border-blue-200/80 bg-gradient-to-r from-white to-blue-50/50">
        <CardContent className="p-6">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-blue-700 text-white shadow-sm">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                  Peserta Ujian Akhir Semester
                </p>
                <h1 className="text-xl font-bold text-slate-900">
                  {profile?.nama ?? "Memuat..."}
                </h1>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm text-slate-600">
                  <span className="inline-flex items-center gap-1.5">
                    <User className="h-4 w-4 text-slate-400" />
                    NIM:{" "}
                    <strong className="font-mono text-slate-800">
                      {profile?.nim ?? "-"}
                    </strong>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-slate-400" />
                    Program Studi:{" "}
                    <strong className="text-slate-800">
                      {profile?.prodi ?? "-"}
                    </strong>
                  </span>
                </div>
              </div>
            </div>

            <Button variant="outline" size="sm" onClick={loadExams}>
              <RefreshCw className="h-4 w-4" />
              <span>Segarkan Jadwal</span>
            </Button>
          </div>
        </CardContent>
      </Card>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Daftar Jadwal Ujian */}
      <div className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Jadwal Ujian Akhir Semester (UAS)
          </h2>
          <p className="text-sm text-slate-600">
            Pilih mata kuliah yang sedang berlangsung dan masukkan Token Ujian
            yang diberikan oleh dosen pengawas.
          </p>
        </div>

        {loading ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Memuat jadwal ujian Anda...
            </CardContent>
          </Card>
        ) : exams.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Belum ada jadwal Ujian Akhir Semester yang tersedia saat ini.
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-5 md:grid-cols-2">
            {exams.map((exam) => {
              const statusBadgeVariant =
                exam.statusUjian === "Berlangsung"
                  ? "success"
                  : exam.statusUjian === "Belum Mulai"
                  ? "secondary"
                  : "outline";

              const isAttemptFinished = exam.attempt?.status === "SELESAI";
              const isAttemptRunning = exam.attempt?.status === "MENGERJAKAN";

              return (
                <Card key={exam.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.kodeMk && (
                            <Badge variant="outline">{exam.kodeMk}</Badge>
                          )}
                          <Badge variant={statusBadgeVariant}>
                            {exam.statusUjian}
                          </Badge>
                          {isAttemptRunning && (
                            <Badge variant="warning">Sedang Dikerjakan</Badge>
                          )}
                        </div>
                        <CardTitle className="text-lg pt-1">
                          {exam.mataKuliah}
                        </CardTitle>
                      </div>
                    </div>
                    {exam.deskripsi && (
                      <CardDescription>{exam.deskripsi}</CardDescription>
                    )}
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="space-y-2 rounded-lg bg-slate-50 p-3.5 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>
                          <strong>Mulai:</strong>{" "}
                          {formatTanggalIndonesia(exam.waktuMulai)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
                        <span>
                          <strong>Batas Akhir:</strong>{" "}
                          {formatTanggalIndonesia(exam.waktuSelesai)}
                        </span>
                      </div>
                      <div className="flex items-center gap-4 pt-1">
                        <span className="inline-flex items-center gap-1.5">
                          <Clock className="h-4 w-4 text-slate-400" />
                          Durasi: <strong>{exam.durasiMenit} menit</strong>
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <BookOpen className="h-4 w-4 text-slate-400" />
                          Jumlah Soal: <strong>{exam.jumlahSoal} butir</strong>
                        </span>
                      </div>
                    </div>

                    {isAttemptFinished &&
                      exam.attempt?.totalNilai !== null &&
                      exam.attempt?.totalNilai !== undefined && (
                        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs">
                          <span className="inline-flex items-center gap-1.5 font-medium text-emerald-900">
                            <Award className="h-4 w-4 text-emerald-700" />
                            Nilai Akhir Anda:
                          </span>
                          <span className="text-sm font-bold text-emerald-800">
                            {exam.attempt.totalNilai.toFixed(2)} (Grade{" "}
                            {exam.attempt.grade})
                          </span>
                        </div>
                      )}

                    <div className="pt-1">
                      {isAttemptFinished ? (
                        <Button
                          variant="outline"
                          className="w-full"
                          onClick={() => router.push(`/ujian/${exam.id}`)}
                        >
                          <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                          <span>Lihat Ringkasan Ujian</span>
                        </Button>
                      ) : exam.statusUjian === "Berlangsung" ? (
                        <Button
                          className="w-full"
                          onClick={() => openTokenModal(exam)}
                        >
                          <PlayCircle className="h-4 w-4" />
                          <span>
                            {isAttemptRunning
                              ? "Lanjutkan Ujian"
                              : "Mulai Ujian"}
                          </span>
                        </Button>
                      ) : exam.statusUjian === "Belum Mulai" ? (
                        <Button variant="secondary" className="w-full" disabled>
                          <Clock className="h-4 w-4" />
                          <span>Ujian Belum Dibuka</span>
                        </Button>
                      ) : (
                        <Button variant="outline" className="w-full" disabled>
                          <span>Waktu Ujian Telah Berakhir</span>
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Verifikasi Token Ujian */}
      <Dialog
        open={Boolean(selectedExam)}
        onOpenChange={(open) => !open && setSelectedExam(null)}
      >
        <DialogContent className="max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <KeyRound className="h-5 w-5 text-blue-700" />
              <span>Verifikasi Token Ujian</span>
            </DialogTitle>
            <DialogDescription>
              Masukkan Token Ujian untuk memulai mata kuliah{" "}
              <strong className="text-slate-900">
                {selectedExam?.mataKuliah}
              </strong>
              .
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleStartExam} className="space-y-4">
            <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900 space-y-1">
              <p className="font-semibold flex items-center gap-1.5">
                <ShieldAlert className="h-4 w-4 text-amber-700" />
                <span>Tata Tertib Ujian CBT:</span>
              </p>
              <ul className="list-disc pl-4 space-y-0.5 text-amber-800">
                <li>
                  Ujian akan dibuka dalam mode layar penuh (Fullscreen).
                </li>
                <li>
                  Dilarang berpindah tab atau jendela peramban selama ujian
                  berlangsung.
                </li>
                <li>
                  Jawaban tersimpan otomatis setiap kali Anda memilih atau
                  mengetik.
                </li>
              </ul>
            </div>

            <div className="space-y-2">
              <Label htmlFor="examToken">Token Ujian</Label>
              <Input
                id="examToken"
                placeholder="Masukkan token (contoh: UAS2026)"
                value={tokenInput}
                onChange={(e) => setTokenInput(e.target.value.toUpperCase())}
                className="font-mono text-center text-lg font-bold tracking-widest uppercase"
                autoFocus
                required
              />
            </div>

            {tokenError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {tokenError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setSelectedExam(null)}
                disabled={starting}
              >
                Batal
              </Button>
              <Button type="submit" disabled={starting}>
                {starting ? "Memverifikasi..." : "Mulai Kerjakan Ujian"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
