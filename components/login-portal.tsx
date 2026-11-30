"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BookOpenCheck,
  GraduationCap,
  Info,
  KeyRound,
  Lock,
  ShieldCheck,
  User,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";

export function LoginPortal() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"MAHASISWA" | "ADMIN_DOSEN">(
    "MAHASISWA"
  );
  const [nim, setNim] = useState("");
  const [nidnOrEmail, setNidnOrEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setLoading(true);

    try {
      const identifier = activeTab === "MAHASISWA" ? nim : nidnOrEmail;
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          mode: activeTab,
          identifier,
          password,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Gagal masuk ke sistem.");
        return;
      }

      if (data.user.role === "ADMIN_DOSEN") {
        router.push("/dosen");
      } else {
        router.push("/mahasiswa");
      }
      router.refresh();
    } catch {
      setError("Tidak dapat terhubung ke server. Silakan coba kembali.");
    } finally {
      setLoading(false);
    }
  }

  function fillDemoMahasiswa(demoNim: string) {
    setActiveTab("MAHASISWA");
    setNim(demoNim);
    setPassword("password123");
    setError(null);
  }

  function fillDemoDosen() {
    setActiveTab("ADMIN_DOSEN");
    setNidnOrEmail("dosen@kampus.ac.id");
    setPassword("password123");
    setError(null);
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-slate-50 via-blue-50/40 to-slate-100 flex flex-col justify-center px-4 py-10">
      <div className="mx-auto w-full max-w-5xl grid gap-8 lg:grid-cols-12 items-start">
        {/* Bagian Informasi Kampus */}
        <div className="lg:col-span-5 space-y-6 pt-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-blue-200 bg-blue-50 px-3.5 py-1.5 text-xs font-semibold text-blue-800">
            <ShieldCheck className="h-4 w-4" />
            <span>Sistem Evaluasi Akademik Resmi</span>
          </div>

          <div className="space-y-3">
            <div className="flex items-center gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-700 text-white shadow-md">
                <GraduationCap className="h-7 w-7" />
              </div>
              <div>
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Portal Ujian Akhir Semester
                </h1>
                <p className="text-sm font-medium text-blue-700">
                  Computer-Based Test (CBT) Perguruan Tinggi
                </p>
              </div>
            </div>
            <p className="text-sm leading-relaxed text-slate-600">
              Selamat datang di portal resmi pelaksanaan Ujian Akhir Semester
              (UAS). Silakan masuk menggunakan kredensial akademik Anda untuk
              mengikuti ujian atau mengelola bank soal dan pemantauan ujian.
            </p>
          </div>

          {/* Kotak Akun Demo */}
          <Card className="border-blue-200/80 bg-white/90 shadow-sm">
            <CardHeader className="pb-3">
              <div className="flex items-center gap-2 text-blue-800">
                <Info className="h-4 w-4" />
                <CardTitle className="text-sm font-semibold text-blue-900">
                  Kredensial Demo (Uji Coba)
                </CardTitle>
              </div>
              <CardDescription className="text-xs">
                Klik salah satu akun di bawah untuk mengisi formulir login
                secara otomatis.
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-3 text-xs">
              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    Mahasiswa (Andi Pratama)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    onClick={() => fillDemoMahasiswa("210101001")}
                  >
                    Isi Akun
                  </Button>
                </div>
                <div className="text-slate-600 space-y-0.5">
                  <p>
                    NIM: <code className="font-mono font-semibold">210101001</code>{" "}
                    (atau <code className="font-mono">210101002</code>,{" "}
                    <code className="font-mono">210101003</code>)
                  </p>
                  <p>
                    Kata Sandi:{" "}
                    <code className="font-mono font-semibold">password123</code>
                  </p>
                  <p>
                    Token Ujian Aktif:{" "}
                    <code className="font-mono font-semibold text-blue-700">
                      UAS2026
                    </code>
                  </p>
                </div>
              </div>

              <div className="rounded-lg border border-slate-200 bg-slate-50 p-3 space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-slate-800">
                    Dosen / Admin (Dr. Budi Santoso)
                  </span>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 px-2.5 text-xs"
                    onClick={fillDemoDosen}
                  >
                    Isi Akun
                  </Button>
                </div>
                <div className="text-slate-600 space-y-0.5">
                  <p>
                    Email:{" "}
                    <code className="font-mono font-semibold">
                      dosen@kampus.ac.id
                    </code>{" "}
                    (NIDN: <code className="font-mono">0015088201</code>)
                  </p>
                  <p>
                    Kata Sandi:{" "}
                    <code className="font-mono font-semibold">password123</code>
                  </p>
                </div>
              </div>
            </CardContent>
          </Card>
        </div>

        {/* Kartu Formulir Login */}
        <div className="lg:col-span-7">
          <Card className="border-slate-200 shadow-lg">
            <CardHeader className="space-y-1 border-b border-slate-100 pb-5">
              <div className="flex items-center gap-2">
                <BookOpenCheck className="h-5 w-5 text-blue-700" />
                <CardTitle className="text-xl">Masuk ke Portal CBT</CardTitle>
              </div>
              <CardDescription>
                Pilih peran Anda dan masukkan data autentikasi yang terdaftar.
              </CardDescription>
            </CardHeader>

            <CardContent className="pt-6">
              <Tabs
                value={activeTab}
                onValueChange={(val) => {
                  setActiveTab(val as "MAHASISWA" | "ADMIN_DOSEN");
                  setError(null);
                }}
              >
                <TabsList className="grid w-full grid-cols-2 mb-6">
                  <TabsTrigger value="MAHASISWA">Mahasiswa</TabsTrigger>
                  <TabsTrigger value="ADMIN_DOSEN">Dosen / Admin</TabsTrigger>
                </TabsList>

                <form onSubmit={handleSubmit} className="space-y-4">
                  <TabsContent value="MAHASISWA" className="mt-0 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="nim">
                        NIM (Nomor Induk Mahasiswa)
                      </Label>
                      <div className="relative">
                        <User className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="nim"
                          type="text"
                          placeholder="Contoh: 210101001"
                          value={nim}
                          onChange={(e) => setNim(e.target.value)}
                          className="pl-9"
                          required={activeTab === "MAHASISWA"}
                        />
                      </div>
                    </div>
                  </TabsContent>

                  <TabsContent value="ADMIN_DOSEN" className="mt-0 space-y-4">
                    <div className="space-y-2">
                      <Label htmlFor="nidnOrEmail">NIDN atau Email Dosen</Label>
                      <div className="relative">
                        <KeyRound className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                        <Input
                          id="nidnOrEmail"
                          type="text"
                          placeholder="Contoh: dosen@kampus.ac.id atau 0015088201"
                          value={nidnOrEmail}
                          onChange={(e) => setNidnOrEmail(e.target.value)}
                          className="pl-9"
                          required={activeTab === "ADMIN_DOSEN"}
                        />
                      </div>
                    </div>
                  </TabsContent>

                  <div className="space-y-2">
                    <Label htmlFor="password">Kata Sandi</Label>
                    <div className="relative">
                      <Lock className="absolute left-3 top-3 h-4 w-4 text-slate-400" />
                      <Input
                        id="password"
                        type="password"
                        placeholder="Masukkan kata sandi Anda"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        className="pl-9"
                        required
                      />
                    </div>
                  </div>

                  {error && (
                    <div
                      role="alert"
                      className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700"
                    >
                      {error}
                    </div>
                  )}

                  <Button
                    type="submit"
                    className="w-full h-11 text-base"
                    disabled={loading}
                  >
                    {loading ? "Memverifikasi..." : "Masuk ke Portal"}
                  </Button>
                </form>
              </Tabs>

              <p className="mt-6 text-center text-xs text-slate-500">
                Pastikan Anda menggunakan peramban versi terbaru dan koneksi
                internet yang stabil selama ujian berlangsung.
              </p>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
