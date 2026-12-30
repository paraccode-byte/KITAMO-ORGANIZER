'use client';

import React from 'react';
import { Sun, Moon, Check } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { SettingsSubNav } from '@/features/settings/SettingsSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';

export default function AppearanceSettingsPage() {
  const { db, setTheme } = useKitamo();
  const currentTheme = db.settings.theme;

  return (
    <AppShell
      title="Tampilan & Tema"
      subtitle="Pilih Light Mode (Sage Green & Ivory) atau Dark Mode sesuai kenyamanan mata Anda."
      breadcrumbs={[
        { label: 'Pengaturan', href: '/settings' },
        { label: 'Appearance' },
      ]}
    >
      <SettingsSubNav />

      <Card>
        <CardHeader
          title="Pilih Tema Antarmuka"
          subtitle="Preferensi tema disimpan otomatis di local storage browser Anda."
        />
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 max-w-2xl">
          <button
            type="button"
            onClick={() => setTheme('light')}
            className={`p-5 rounded-2xl border text-left transition-all ${
              currentTheme === 'light'
                ? 'border-primary ring-2 ring-primary/30 bg-[#F8F6F1]'
                : 'border-border bg-surface hover:border-primary/40'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-[#E6EFE8] text-[#4E7257]">
                <Sun className="h-5 w-5" />
              </div>
              {currentTheme === 'light' && (
                <span className="h-6 w-6 rounded-full bg-[#4E7257] text-white flex items-center justify-center">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <div className="font-semibold text-[#1C221E]">
              Light Mode (Ivory & Sage)
            </div>
            <p className="text-xs text-[#5B655E] mt-1">
              Latar ivory lembut, aksen sage green elegan, dan kontras tinggi
              untuk operasional siang hari.
            </p>
          </button>

          <button
            type="button"
            onClick={() => setTheme('dark')}
            className={`p-5 rounded-2xl border text-left transition-all ${
              currentTheme === 'dark'
                ? 'border-primary ring-2 ring-primary/30 bg-[#19201B]'
                : 'border-border bg-surface hover:border-primary/40'
            }`}
          >
            <div className="flex items-center justify-between mb-3">
              <div className="p-2.5 rounded-xl bg-[#203125] text-[#669170]">
                <Moon className="h-5 w-5" />
              </div>
              {currentTheme === 'dark' && (
                <span className="h-6 w-6 rounded-full bg-[#669170] text-[#0F1410] flex items-center justify-center">
                  <Check className="h-3.5 w-3.5" />
                </span>
              )}
            </div>
            <div className="font-semibold text-foreground">
              Dark Mode (Deep Forest)
            </div>
            <p className="text-xs text-muted-foreground mt-1">
              Permukaan gelap bernuansa sage neutral untuk mengurangi silau di
              ruang minim cahaya.
            </p>
          </button>
        </div>
      </Card>
    </AppShell>
  );
}
