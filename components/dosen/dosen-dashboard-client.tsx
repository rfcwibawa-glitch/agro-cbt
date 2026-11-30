"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Award,
  BookOpen,
  CalendarClock,
  ClipboardList,
  Edit3,
  KeyRound,
  Plus,
  RefreshCw,
  Trash2,
  Users,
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
import { Switch } from "@/components/ui/switch";
import { Textarea } from "@/components/ui/textarea";
import { formatTanggalIndonesia } from "@/lib/utils";

interface ExamSummary {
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
  jumlahSoal: number;
  jumlahPeserta: number;
  sedangMengerjakan: number;
}

interface StatsData {
  totalMahasiswa: number;
  totalMataKuliah: number;
  ujianAktif: number;
  rataRataNilai: number;
}

function toDatetimeLocalValue(isoOrDate: string | Date): string {
  const d = typeof isoOrDate === "string" ? new Date(isoOrDate) : isoOrDate;
  const offsetMs = d.getTimezoneOffset() * 60 * 1000;
  const local = new Date(d.getTime() - offsetMs);
  return local.toISOString().slice(0, 16);
}

function getExamStatus(exam: ExamSummary): {
  label: "Belum Mulai" | "Berlangsung" | "Selesai" | "Nonaktif";
  variant: "secondary" | "success" | "outline" | "destructive";
} {
  if (!exam.aktif) {
    return { label: "Nonaktif", variant: "destructive" };
  }
  const now = Date.now();
  const start = new Date(exam.waktuMulai).getTime();
  const end = new Date(exam.waktuSelesai).getTime();
  if (now < start) return { label: "Belum Mulai", variant: "secondary" };
  if (now > end) return { label: "Selesai", variant: "outline" };
  return { label: "Berlangsung", variant: "success" };
}

export function DosenDashboardClient() {
  const [stats, setStats] = useState<StatsData>({
    totalMahasiswa: 0,
    totalMataKuliah: 0,
    ujianAktif: 0,
    rataRataNilai: 0,
  });
  const [exams, setExams] = useState<ExamSummary[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Modal Tambah/Edit Ujian
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mataKuliah, setMataKuliah] = useState("");
  const [kodeMk, setKodeMk] = useState("");
  const [deskripsi, setDeskripsi] = useState("");
  const [durasiMenit, setDurasiMenit] = useState("90");
  const [waktuMulai, setWaktuMulai] = useState("");
  const [waktuSelesai, setWaktuSelesai] = useState("");
  const [token, setToken] = useState("");
  const [acakSoal, setAcakSoal] = useState(false);
  const [acakOpsi, setAcakOpsi] = useState(false);
  const [tampilkanNilai, setTampilkanNilai] = useState(true);
  const [saving, setSaving] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  // Modal Hapus
  const [deleteTarget, setDeleteTarget] = useState<ExamSummary | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadData = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch("/api/dosen/exams", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal memuat data ujian.");
        return;
      }
      setStats(data.stats);
      setExams(data.exams);
    } catch {
      setError("Gagal terhubung ke server.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    void Promise.resolve().then(() => {
      if (active) void loadData();
    });
    return () => {
      active = false;
    };
  }, [loadData]);

  function openCreateModal() {
    const now = new Date();
    const twoHoursLater = new Date(now.getTime() + 2 * 60 * 60 * 1000);
    setEditingId(null);
    setMataKuliah("");
    setKodeMk("");
    setDeskripsi("");
    setDurasiMenit("90");
    setWaktuMulai(toDatetimeLocalValue(now));
    setWaktuSelesai(toDatetimeLocalValue(twoHoursLater));
    setToken("");
    setAcakSoal(false);
    setAcakOpsi(false);
    setTampilkanNilai(true);
    setFormError(null);
    setModalOpen(true);
  }

  function openEditModal(exam: ExamSummary) {
    setEditingId(exam.id);
    setMataKuliah(exam.mataKuliah);
    setKodeMk(exam.kodeMk ?? "");
    setDeskripsi(exam.deskripsi ?? "");
    setDurasiMenit(String(exam.durasiMenit));
    setWaktuMulai(toDatetimeLocalValue(exam.waktuMulai));
    setWaktuSelesai(toDatetimeLocalValue(exam.waktuSelesai));
    setToken(exam.token);
    setAcakSoal(exam.acakSoal);
    setAcakOpsi(exam.acakOpsi);
    setTampilkanNilai(exam.tampilkanNilai);
    setFormError(null);
    setModalOpen(true);
  }

  async function handleSaveExam(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    setSaving(true);

    try {
      const payload = {
        mataKuliah,
        kodeMk,
        deskripsi,
        durasiMenit: Number(durasiMenit),
        waktuMulai: new Date(waktuMulai).toISOString(),
        waktuSelesai: new Date(waktuSelesai).toISOString(),
        token,
        acakSoal,
        acakOpsi,
        tampilkanNilai,
      };

      const url = editingId
        ? `/api/dosen/exams/${editingId}`
        : "/api/dosen/exams";
      const method = editingId ? "PATCH" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) {
        setFormError(data.error || "Gagal menyimpan data ujian.");
        return;
      }

      setModalOpen(false);
      await loadData();
    } catch {
      setFormError("Terjadi kesalahan saat menyimpan ujian.");
    } finally {
      setSaving(false);
    }
  }

  async function handleRefreshToken(examId: string) {
    const res = await fetch(`/api/dosen/exams/${examId}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ refreshToken: true }),
    });
    if (res.ok) {
      await loadData();
    }
  }

  async function handleDeleteExam() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/dosen/exams/${deleteTarget.id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setDeleteTarget(null);
        await loadData();
      }
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-8">
      {/* Header Bagian */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Dasbor Dosen &amp; Administrator
          </h1>
          <p className="text-sm text-slate-600">
            Kelola jadwal Ujian Akhir Semester, bank soal, pemantauan peserta,
            dan rekapitulasi nilai mahasiswa.
          </p>
        </div>
        <Button onClick={openCreateModal} className="self-start sm:self-auto">
          <Plus className="h-4 w-4" />
          <span>Buat Ujian Baru</span>
        </Button>
      </div>

      {/* Kartu Statistik */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Total Mahasiswa
            </CardTitle>
            <Users className="h-4 w-4 text-blue-700" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.totalMahasiswa}
            </div>
            <p className="text-xs text-slate-500">Peserta terdaftar di sistem</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Total Mata Kuliah
            </CardTitle>
            <BookOpen className="h-4 w-4 text-indigo-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.totalMataKuliah}
            </div>
            <p className="text-xs text-slate-500">Paket ujian UAS tersimpan</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Ujian Aktif
            </CardTitle>
            <Activity className="h-4 w-4 text-emerald-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.ujianAktif}
            </div>
            <p className="text-xs text-slate-500">Sedang berlangsung saat ini</p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium text-slate-600">
              Rata-rata Nilai
            </CardTitle>
            <Award className="h-4 w-4 text-amber-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-slate-900">
              {stats.rataRataNilai.toFixed(1)}
            </div>
            <p className="text-xs text-slate-500">Dari seluruh ujian selesai</p>
          </CardContent>
        </Card>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-sm text-red-700">
          {error}
        </div>
      )}

      {/* Daftar Ujian */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-semibold text-slate-900">
            Daftar Ujian Akhir Semester (UAS)
          </h2>
          <Button variant="ghost" size="sm" onClick={loadData}>
            <RefreshCw className="h-4 w-4" />
            <span>Segarkan</span>
          </Button>
        </div>

        {loading ? (
          <Card>
            <CardContent className="py-12 text-center text-sm text-slate-500">
              Memuat daftar ujian...
            </CardContent>
          </Card>
        ) : exams.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center space-y-3">
              <p className="text-sm text-slate-500">
                Belum ada jadwal ujian yang dibuat.
              </p>
              <Button onClick={openCreateModal}>
                <Plus className="h-4 w-4" />
                <span>Buat Ujian Pertama</span>
              </Button>
            </CardContent>
          </Card>
        ) : (
          <div className="grid gap-4 lg:grid-cols-2">
            {exams.map((exam) => {
              const status = getExamStatus(exam);
              return (
                <Card key={exam.id} className="flex flex-col justify-between">
                  <CardHeader className="pb-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          {exam.kodeMk && (
                            <Badge variant="outline">{exam.kodeMk}</Badge>
                          )}
                          <Badge variant={status.variant}>{status.label}</Badge>
                          {exam.sedangMengerjakan > 0 && (
                            <Badge variant="default">
                              {exam.sedangMengerjakan} sedang mengerjakan
                            </Badge>
                          )}
                        </div>
                        <CardTitle className="text-lg">
                          {exam.mataKuliah}
                        </CardTitle>
                        {exam.deskripsi && (
                          <CardDescription className="line-clamp-2">
                            {exam.deskripsi}
                          </CardDescription>
                        )}
                      </div>
                      <div className="flex items-center gap-1">
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Ubah Pengaturan Ujian"
                          onClick={() => openEditModal(exam)}
                        >
                          <Edit3 className="h-4 w-4" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Hapus Ujian"
                          className="text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => setDeleteTarget(exam)}
                        >
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                    </div>
                  </CardHeader>

                  <CardContent className="space-y-4">
                    <div className="grid grid-cols-2 gap-3 rounded-lg bg-slate-50 p-3 text-xs text-slate-600">
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
                        <div>
                          <p className="font-medium text-slate-800">Mulai</p>
                          <p>{formatTanggalIndonesia(exam.waktuMulai)}</p>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <CalendarClock className="h-4 w-4 text-slate-400 shrink-0" />
                        <div>
                          <p className="font-medium text-slate-800">Selesai</p>
                          <p>{formatTanggalIndonesia(exam.waktuSelesai)}</p>
                        </div>
                      </div>
                      <div>
                        <span className="font-medium text-slate-800">
                          Durasi:
                        </span>{" "}
                        {exam.durasiMenit} menit
                      </div>
                      <div>
                        <span className="font-medium text-slate-800">
                          Bank Soal:
                        </span>{" "}
                        {exam.jumlahSoal} butir soal
                      </div>
                    </div>

                    {/* Token Ujian */}
                    <div className="flex items-center justify-between rounded-lg border border-blue-200 bg-blue-50/60 px-3.5 py-2.5">
                      <div className="flex items-center gap-2">
                        <KeyRound className="h-4 w-4 text-blue-700" />
                        <span className="text-xs font-medium text-blue-900">
                          Token Ujian:
                        </span>
                        <code className="rounded bg-white px-2 py-0.5 font-mono text-sm font-bold tracking-wider text-blue-800 border border-blue-200">
                          {exam.token}
                        </code>
                      </div>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        className="h-7 text-xs"
                        onClick={() => handleRefreshToken(exam.id)}
                      >
                        <RefreshCw className="h-3.5 w-3.5" />
                        <span>Perbarui Token</span>
                      </Button>
                    </div>

                    {/* Pengaturan Ringkas */}
                    <div className="flex flex-wrap gap-1.5 text-xs">
                      <Badge variant="secondary">
                        Acak Soal: {exam.acakSoal ? "Ya" : "Tidak"}
                      </Badge>
                      <Badge variant="secondary">
                        Acak Opsi: {exam.acakOpsi ? "Ya" : "Tidak"}
                      </Badge>
                      <Badge variant="secondary">
                        Tampilkan Nilai: {exam.tampilkanNilai ? "Ya" : "Tidak"}
                      </Badge>
                    </div>

                    {/* Tombol Aksi */}
                    <div className="grid grid-cols-3 gap-2 pt-1">
                      <Button asChild variant="default" size="sm">
                        <Link href={`/dosen/ujian/${exam.id}?tab=soal`}>
                          <ClipboardList className="h-3.5 w-3.5" />
                          <span>Bank Soal</span>
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dosen/ujian/${exam.id}?tab=monitoring`}>
                          <Activity className="h-3.5 w-3.5" />
                          <span>Monitoring</span>
                        </Link>
                      </Button>
                      <Button asChild variant="outline" size="sm">
                        <Link href={`/dosen/ujian/${exam.id}?tab=penilaian`}>
                          <Award className="h-3.5 w-3.5" />
                          <span>Nilai &amp; CSV</span>
                        </Link>
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>

      {/* Modal Tambah / Edit Ujian */}
      <Dialog open={modalOpen} onOpenChange={setModalOpen}>
        <DialogContent className="max-w-xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              {editingId ? "Ubah Pengaturan Ujian" : "Buat Ujian UAS Baru"}
            </DialogTitle>
            <DialogDescription>
              Lengkapi informasi mata kuliah, jadwal pelaksanaan, dan
              pengaturan pengacakan ujian.
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveExam} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="sm:col-span-2 space-y-1.5">
                <Label htmlFor="mataKuliah">Nama Mata Kuliah</Label>
                <Input
                  id="mataKuliah"
                  placeholder="Contoh: Pemrograman Web Lanjut"
                  value={mataKuliah}
                  onChange={(e) => setMataKuliah(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="kodeMk">Kode MK (Opsional)</Label>
                <Input
                  id="kodeMk"
                  placeholder="IF401"
                  value={kodeMk}
                  onChange={(e) => setKodeMk(e.target.value)}
                />
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="deskripsi">Petunjuk / Deskripsi Ujian</Label>
              <Textarea
                id="deskripsi"
                rows={2}
                placeholder="Tuliskan petunjuk pengerjaan ujian bagi mahasiswa..."
                value={deskripsi}
                onChange={(e) => setDeskripsi(e.target.value)}
              />
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="durasiMenit">Durasi Ujian (Menit)</Label>
                <Input
                  id="durasiMenit"
                  type="number"
                  min={5}
                  max={360}
                  value={durasiMenit}
                  onChange={(e) => setDurasiMenit(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="token">
                  Token Ujian (Kosongkan untuk acak otomatis)
                </Label>
                <Input
                  id="token"
                  placeholder="Contoh: UAS2026"
                  value={token}
                  onChange={(e) => setToken(e.target.value.toUpperCase())}
                />
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="waktuMulai">Waktu Mulai</Label>
                <Input
                  id="waktuMulai"
                  type="datetime-local"
                  value={waktuMulai}
                  onChange={(e) => setWaktuMulai(e.target.value)}
                  required
                />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="waktuSelesai">Waktu Selesai</Label>
                <Input
                  id="waktuSelesai"
                  type="datetime-local"
                  value={waktuSelesai}
                  onChange={(e) => setWaktuSelesai(e.target.value)}
                  required
                />
              </div>
            </div>

            <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50 p-3.5">
              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="acakSoal" className="text-sm font-medium">
                    Acak Urutan Soal
                  </Label>
                  <p className="text-xs text-slate-500">
                    Setiap mahasiswa menerima urutan soal yang berbeda.
                  </p>
                </div>
                <Switch
                  id="acakSoal"
                  checked={acakSoal}
                  onCheckedChange={setAcakSoal}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label htmlFor="acakOpsi" className="text-sm font-medium">
                    Acak Opsi Jawaban (Pilihan Ganda)
                  </Label>
                  <p className="text-xs text-slate-500">
                    Mengacak posisi pilihan A, B, C, D, E per soal.
                  </p>
                </div>
                <Switch
                  id="acakOpsi"
                  checked={acakOpsi}
                  onCheckedChange={setAcakOpsi}
                />
              </div>

              <div className="flex items-center justify-between">
                <div>
                  <Label
                    htmlFor="tampilkanNilai"
                    className="text-sm font-medium"
                  >
                    Tampilkan Nilai Setelah Selesai
                  </Label>
                  <p className="text-xs text-slate-500">
                    Mahasiswa langsung melihat nilai PG/total usai submit.
                  </p>
                </div>
                <Switch
                  id="tampilkanNilai"
                  checked={tampilkanNilai}
                  onCheckedChange={setTampilkanNilai}
                />
              </div>
            </div>

            {formError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
                {formError}
              </div>
            )}

            <DialogFooter>
              <Button
                type="button"
                variant="outline"
                onClick={() => setModalOpen(false)}
              >
                Batal
              </Button>
              <Button type="submit" disabled={saving}>
                {saving ? "Menyimpan..." : "Simpan Ujian"}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* Modal Konfirmasi Hapus */}
      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Konfirmasi Penghapusan Ujian</DialogTitle>
            <DialogDescription>
              Apakah Anda yakin ingin menghapus ujian{" "}
              <strong className="text-slate-900">
                {deleteTarget?.mataKuliah}
              </strong>
              ? Seluruh soal, jawaban mahasiswa, dan log pelanggaran pada ujian
              ini akan terhapus secara permanen.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setDeleteTarget(null)}
              disabled={deleting}
            >
              Batal
            </Button>
            <Button
              variant="destructive"
              onClick={handleDeleteExam}
              disabled={deleting}
            >
              {deleting ? "Menghapus..." : "Ya, Hapus Ujian"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
