import Link from 'next/link';
import { FileQuestion } from 'lucide-react';

export default function NotFoundPage() {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <div className="max-w-md w-full rounded-2xl border border-border bg-surface p-8 text-center shadow-card">
        <div className="p-3.5 rounded-2xl bg-primary/10 text-primary inline-flex mb-4">
          <FileQuestion className="h-9 w-9" />
        </div>
        <h1 className="text-2xl font-bold text-foreground">
          404 — Halaman Tidak Ditemukan
        </h1>
        <p className="text-sm text-muted-foreground mt-2">
          Halaman yang Anda cari tidak tersedia atau telah dipindahkan di
          KITAMO ORGANIZER.
        </p>
        <Link
          href="/dashboard"
          className="inline-flex items-center justify-center mt-6 h-10 px-5 rounded-xl bg-primary text-primary-foreground text-sm font-medium hover:opacity-90 transition-opacity"
        >
          Kembali ke Dashboard
        </Link>
      </div>
    </div>
  );
}
