'use client';

import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  CheckCircle2,
  AlertCircle,
  Database,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SettingsSubNav } from '@/features/settings/SettingsSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import {
  downloadBackupJson,
  validateBackupJson,
  type BackupPreviewInfo,
} from '@/services/backupService';
import { formatDateTimeID } from '@/utils/format';

export default function BackupRestorePage() {
  const { db, restoreBackup, logActivity } = useKitamo();
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [preview, setPreview] = useState<BackupPreviewInfo | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [lastBackupDownloaded, setLastBackupDownloaded] = useState<
    string | null
  >(null);

  const handleDownloadBackup = () => {
    const exported = downloadBackupJson(db);
    setLastBackupDownloaded(exported.exportedAt);
    logActivity(
      'backup',
      'settings',
      'backup-json',
      'Mengunduh file backup JSON seluruh database KITAMO ORGANIZER.'
    );
    toast.success('File backup JSON berhasil diunduh.');
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const content = String(reader.result ?? '');
      const result = validateBackupJson(content);
      setPreview(result);
      if (!result.valid) {
        toast.error(result.error || 'File backup tidak valid.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleConfirmRestore = () => {
    if (!preview?.valid || !preview.parsed) return;
    // Save safety pre-restore snapshot in sessionStorage
    try {
      sessionStorage.setItem(
        'kitamo_pre_restore_snapshot',
        JSON.stringify(db)
      );
    } catch {
      // ignore quota errors
    }
    restoreBackup(preview.parsed);
    setConfirmOpen(false);
    setPreview(null);
  };

  return (
    <AppShell
      title="Backup & Restore Data"
      subtitle="Ekspor seluruh data lokal menjadi file JSON atau pulihkan kembali dari file backup."
      requiredPermission="settings.manage"
      breadcrumbs={[
        { label: 'Pengaturan', href: '/settings' },
        { label: 'Backup & Restore' },
      ]}
    >
      <SettingsSubNav />

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Export JSON */}
        <Card className="flex flex-col justify-between gap-4">
          <div>
            <CardHeader
              title="Download Backup JSON"
              subtitle="Unduh seluruh entity beserta relasi ID yang stabil."
            />
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5 text-xs mb-4">
              {[
                { label: 'Event', count: db.events.length },
                { label: 'Klien', count: db.clients.length },
                { label: 'Transaksi Klien', count: db.clientPayments.length },
                { label: 'Pengeluaran', count: db.expenses.length },
                { label: 'Vendor', count: db.vendors.length },
                { label: 'Crew', count: db.crew.length },
              ].map((item) => (
                <div
                  key={item.label}
                  className="p-3 rounded-xl border border-border bg-cream/40 dark:bg-muted/20"
                >
                  <div className="text-muted-foreground">{item.label}</div>
                  <div className="text-base font-bold text-foreground mt-0.5">
                    {item.count}
                  </div>
                </div>
              ))}
            </div>
            {lastBackupDownloaded && (
              <p className="text-xs text-status-good flex items-center gap-1.5">
                <CheckCircle2 className="h-4 w-4" />
                Backup terakhir diunduh:{' '}
                {formatDateTimeID(lastBackupDownloaded)}
              </p>
            )}
          </div>
          <Button
            variant="sage"
            onClick={handleDownloadBackup}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Download Backup JSON
          </Button>
        </Card>

        {/* Restore JSON */}
        <Card className="flex flex-col justify-between gap-4">
          <div>
            <CardHeader
              title="Import / Restore JSON"
              subtitle="Validasi struktur file backup sebelum mengganti data lokal saat ini."
            />
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="hidden"
            />
            <div
              onClick={() => fileInputRef.current?.click()}
              className="cursor-pointer rounded-2xl border-2 border-dashed border-border hover:border-primary/60 p-8 text-center transition-colors bg-cream/25 dark:bg-muted/15"
            >
              <Database className="h-8 w-8 text-primary mx-auto mb-2" />
              <div className="text-sm font-semibold text-foreground">
                Klik untuk memilih file backup (.json)
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Sistem akan memeriksa integritas struktur data sebelum restore.
              </p>
            </div>

            {preview && !preview.valid && (
              <div className="mt-4 p-3.5 rounded-xl bg-status-critical/10 text-status-critical text-xs flex items-start gap-2">
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <div>
                  <div className="font-semibold">File Backup Tidak Valid</div>
                  <div>{preview.error}</div>
                </div>
              </div>
            )}

            {preview && preview.valid && preview.counts && (
              <div className="mt-4 p-4 rounded-xl border border-primary/40 bg-primary/5 space-y-2 text-xs">
                <div className="font-semibold text-foreground flex items-center gap-1.5">
                  <CheckCircle2 className="h-4 w-4 text-status-good" />
                  Struktur Backup Valid — Siap Dipulihkan
                </div>
                <div className="text-muted-foreground">
                  Diekspor pada:{' '}
                  <strong className="text-foreground">
                    {preview.exportedAt
                      ? formatDateTimeID(preview.exportedAt)
                      : '-'}
                  </strong>
                </div>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 pt-1">
                  <span>Users: {preview.counts.users}</span>
                  <span>Events: {preview.counts.events}</span>
                  <span>Clients: {preview.counts.clients}</span>
                  <span>Payments: {preview.counts.transactions}</span>
                  <span>Expenses: {preview.counts.expenses}</span>
                  <span>Vendors: {preview.counts.vendors}</span>
                  <span>Crew: {preview.counts.crew}</span>
                  <span>Assignments: {preview.counts.crewAssignments}</span>
                  <span>Attendance: {preview.counts.attendance}</span>
                </div>
              </div>
            )}
          </div>

          <Button
            variant="outline"
            disabled={!preview?.valid}
            onClick={() => setConfirmOpen(true)}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            Restore Data dari Backup Ini
          </Button>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={confirmOpen}
        onClose={() => setConfirmOpen(false)}
        onConfirm={handleConfirmRestore}
        title="Konfirmasi Restore Database?"
        message="Data lokal saat ini akan diganti dengan isi file backup JSON yang dipilih. Pastikan Anda sudah mengunduh backup kondisi terbaru jika diperlukan."
        confirmLabel="Ya, Restore Sekarang"
        variant="warning"
      />
    </AppShell>
  );
}
