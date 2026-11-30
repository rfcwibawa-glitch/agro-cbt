"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { GraduationCap, LogOut, UserCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PortalHeaderProps {
  nama: string;
  role: "MAHASISWA" | "ADMIN_DOSEN";
  subtitle?: string;
}

export function PortalHeader({ nama, role, subtitle }: PortalHeaderProps) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);

  async function handleLogout() {
    setLoading(true);
    try {
      await fetch("/api/auth/logout", { method: "POST" });
      router.push("/");
      router.refresh();
    } finally {
      setLoading(false);
    }
  }

  return (
    <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur-sm">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-3 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-700 text-white shadow-sm">
            <GraduationCap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-base font-bold tracking-tight text-slate-900">
                Portal UAS CBT
              </span>
              <Badge variant={role === "ADMIN_DOSEN" ? "default" : "secondary"}>
                {role === "ADMIN_DOSEN" ? "Dosen / Admin" : "Mahasiswa"}
              </Badge>
            </div>
            {subtitle && (
              <p className="text-xs text-slate-500">{subtitle}</p>
            )}
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-2 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 sm:flex">
            <UserCircle2 className="h-4 w-4 text-slate-500" />
            <span className="text-sm font-medium text-slate-800">{nama}</span>
          </div>
          <Button
            variant="outline"
            size="sm"
            onClick={handleLogout}
            disabled={loading}
          >
            <LogOut className="h-4 w-4" />
            <span>{loading ? "Keluar..." : "Keluar"}</span>
          </Button>
        </div>
      </div>
    </header>
  );
}
