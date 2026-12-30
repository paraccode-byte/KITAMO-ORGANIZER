'use client';

import React, { useState } from 'react';
import { RefreshCw, Save } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SettingsSubNav } from '@/features/settings/SettingsSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ROLE_LABELS } from '@/config/constants';

export default function SettingsPage() {
  const { db, currentUser, hasPermission, updateSettings, resetDemoData } =
    useKitamo();

  const [appName, setAppName] = useState(db.settings.appName);
  const [logoUrl, setLogoUrl] = useState(db.settings.logoUrl);
  const [dateFormat, setDateFormat] = useState<'DD/MM/YYYY' | 'YYYY-MM-DD'>(
    db.settings.dateFormat
  );
  const [timezone, setTimezone] = useState(db.settings.timezone);
  const [sessionTimeout, setSessionTimeout] = useState(
    String(db.settings.sessionTimeoutMinutes)
  );
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    updateSettings({
      appName: appName.trim() || 'KITAMO ORGANIZER',
      logoUrl: logoUrl.trim() || db.settings.logoUrl,
      dateFormat,
      timezone,
      sessionTimeoutMinutes: Number(sessionTimeout) || 120,
    });
  };

  return (
    <AppShell
      title="Pengaturan Aplikasi"
      subtitle="Konfigurasi profil pengguna, identitas aplikasi, zona waktu, dan data demo."
      breadcrumbs={[{ label: 'Pengaturan' }]}
    >
      <SettingsSubNav />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <Card>
          <CardHeader title="Profil Akun Aktif" />
          {currentUser && (
            <div className="space-y-2.5 text-sm">
              <div className="flex items-center gap-3 pb-3 border-b border-border">
                <div className="h-11 w-11 rounded-xl bg-primary text-primary-foreground font-bold flex items-center justify-center">
                  {currentUser.avatarInitials}
                </div>
                <div>
                  <div className="font-semibold text-foreground">
                    {currentUser.name}
                  </div>
                  <div className="text-xs text-primary font-medium">
                    {ROLE_LABELS[currentUser.roleId]}
                  </div>
                </div>
              </div>
              <div className="text-xs text-muted-foreground">
                Username:{' '}
                <span className="text-foreground font-medium">
                  {currentUser.username}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                Email:{' '}
                <span className="text-foreground font-medium">
                  {currentUser.email}
                </span>
              </div>
              <div className="text-xs text-muted-foreground">
                Telepon:{' '}
                <span className="text-foreground font-medium">
                  {currentUser.phone || '-'}
                </span>
              </div>
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2">
          <CardHeader
            title="General Settings"
            subtitle="Pengaturan regional, format mata uang Rupiah, dan tampilan logo"
          />
          <form onSubmit={handleSave} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <Input
                label="Nama Aplikasi"
                value={appName}
                onChange={(e) => setAppName(e.target.value)}
                disabled={!hasPermission('settings.manage')}
              />
              <Select
                label="Zona Waktu"
                value={timezone}
                onChange={(e) => setTimezone(e.target.value)}
                disabled={!hasPermission('settings.manage')}
                options={[
                  { value: 'Asia/Makassar', label: 'Asia/Makassar (WITA)' },
                  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (WIB)' },
                  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (WIT)' },
                ]}
              />
              <Select
                label="Format Tanggal"
                value={dateFormat}
                onChange={(e) =>
                  setDateFormat(e.target.value as 'DD/MM/YYYY' | 'YYYY-MM-DD')
                }
                disabled={!hasPermission('settings.manage')}
                options={[
                  { value: 'DD/MM/YYYY', label: 'DD/MM/YYYY (30/12/2026)' },
                  { value: 'YYYY-MM-DD', label: 'YYYY-MM-DD (2026-12-30)' },
                ]}
              />
              <Input
                label="Mata Uang"
                value="IDR / Rupiah (Rp)"
                disabled
              />
              <div className="sm:col-span-2">
                <Input
                  label="URL Logo Aplikasi"
                  value={logoUrl}
                  onChange={(e) => setLogoUrl(e.target.value)}
                  disabled={!hasPermission('settings.manage')}
                />
              </div>
              <Input
                label="Durasi Sesi Demo (Menit)"
                type="number"
                min={15}
                value={sessionTimeout}
                onChange={(e) => setSessionTimeout(e.target.value)}
                disabled={!hasPermission('settings.manage')}
              />
            </div>

            {hasPermission('settings.manage') && (
              <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-border">
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setResetConfirmOpen(true)}
                  leftIcon={<RefreshCw className="h-4 w-4" />}
                >
                  Reset Data Demo
                </Button>
                <Button
                  type="submit"
                  variant="sage"
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Simpan Pengaturan
                </Button>
              </div>
            )}
          </form>
        </Card>
      </div>

      <ConfirmDialog
        isOpen={resetConfirmOpen}
        onClose={() => setResetConfirmOpen(false)}
        onConfirm={() => {
          resetDemoData();
          setResetConfirmOpen(false);
        }}
        title="Reset Seluruh Data Demo?"
        message="Seluruh perubahan yang Anda buat di browser akan dihapus dan dikembalikan ke 18 event seed awal KITAMO ORGANIZER."
        confirmLabel="Ya, Reset Data Demo"
      />
    </AppShell>
  );
}
