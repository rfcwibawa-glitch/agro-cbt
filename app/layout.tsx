import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "Portal Ujian Akhir Semester (UAS) - CBT Universitas",
  description:
    "Aplikasi Computer-Based Test (CBT) untuk pelaksanaan Ujian Akhir Semester (UAS) perguruan tinggi di Indonesia.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="id" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 font-sans">
        {children}
      </body>
    </html>
  );
}
