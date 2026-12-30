'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  LogIn,
  ShieldCheck,
  Sun,
  Moon,
  AlertCircle,
  UserCheck,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Card } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ROLE_LABELS } from '@/config/constants';

export default function LoginPage() {
  const router = useRouter();
  const {
    db,
    isHydrated,
    currentUser,
    loginDemo,
    loginAsUser,
    toggleTheme,
  } = useKitamo();

  const [username, setUsername] = useState('owner');
  const [password, setPassword] = useState('kitamo123');
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (isHydrated && currentUser) {
      router.replace('/dashboard');
    }
  }, [isHydrated, currentUser, router]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    if (!username.trim() || !password.trim()) {
      setErrorMsg('Username dan password demo wajib diisi.');
      return;
    }
    const ok = loginDemo(username, password);
    if (ok) {
      router.push('/dashboard');
    } else {
      setErrorMsg('Kredensial demo tidak valid atau akun sedang nonaktif.');
    }
  };

  const handleQuickLogin = (userId: string) => {
    loginAsUser(userId);
    router.push('/dashboard');
  };

  const activeDemoUsers = db.users.filter((u) => u.isActive).slice(0, 4);

  return (
    <div className="min-h-screen bg-background flex flex-col justify-center py-8 px-4 sm:px-6 lg:px-8 relative">
      <button
        type="button"
        onClick={toggleTheme}
        className="fixed top-4 right-4 h-10 w-10 rounded-xl border border-border bg-surface flex items-center justify-center text-muted-foreground hover:text-foreground shadow-sm"
        aria-label="Ubah tema"
      >
        {db.settings.theme === 'dark' ? (
          <Sun className="h-4 w-4" />
        ) : (
          <Moon className="h-4 w-4" />
        )}
      </button>

      <div className="max-w-4xl w-full mx-auto grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left: Brand & Demo Form */}
        <Card className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between">
          <div>
            <BrandLogo
              size="lg"
              logoUrlOverride={db.settings.logoUrl}
              appNameOverride={db.settings.appName}
              className="mb-6"
            />
            <h1 className="text-2xl font-bold text-foreground tracking-tight">
              Masuk ke Dashboard Operasional
            </h1>
            <p className="text-sm text-muted-foreground mt-1.5">
              Sistem manajemen Wedding Organizer & Event Organizer berbasis demo
              frontend-only dengan penyimpanan lokal browser.
            </p>

            <form onSubmit={handleSubmit} className="mt-6 space-y-4">
              {errorMsg && (
                <div className="flex items-start gap-2.5 p-3 rounded-xl bg-status-critical/10 text-status-critical text-xs">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{errorMsg}</span>
                </div>
              )}

              <Input
                label="Username atau Email Demo"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="contoh: owner"
                required
              />

              <Input
                label="Password Demo"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password demo"
                required
              />

              <Button
                type="submit"
                variant="sage"
                className="w-full h-11"
                leftIcon={<LogIn className="h-4 w-4" />}
              >
                Masuk ke KITAMO ORGANIZER
              </Button>
            </form>
          </div>

          <div className="mt-6 pt-4 border-t border-border flex items-start gap-2.5 text-xs text-muted-foreground">
            <ShieldCheck className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>
              <strong>Catatan Simulasi:</strong> Login ini adalah simulasi hak
              akses sisi browser (localStorage) untuk demo produk, bukan
              autentikasi keamanan produksi.
            </span>
          </div>
        </Card>

        {/* Right: Quick Role Switcher */}
        <Card className="lg:col-span-5 p-6 bg-cream/50 dark:bg-muted/20 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <h2 className="text-sm font-semibold text-foreground">
                Akun Demo Tersedia
              </h2>
              <Badge variant="sage" size="sm">
                4 Role
              </Badge>
            </div>
            <p className="text-xs text-muted-foreground mb-4">
              Klik salah satu akun di bawah untuk langsung mencoba hak akses
              tiap role, atau salin kredensial ke form login.
            </p>

            <div className="space-y-2.5">
              {activeDemoUsers.map((user) => (
                <div
                  key={user.id}
                  className="p-3.5 rounded-xl border border-border bg-surface hover:border-primary/50 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-sm font-semibold text-foreground truncate">
                        {user.name}
                      </div>
                      <div className="text-xs text-primary font-medium">
                        {ROLE_LABELS[user.roleId]}
                      </div>
                    </div>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => handleQuickLogin(user.id)}
                      leftIcon={<UserCheck className="h-3.5 w-3.5" />}
                    >
                      Masuk
                    </Button>
                  </div>
                  <div className="mt-2 pt-2 border-t border-border/70 flex items-center justify-between text-[11px] text-muted-foreground">
                    <span>
                      User:{' '}
                      <code className="text-foreground font-semibold">
                        {user.username}
                      </code>
                    </span>
                    <span>
                      Pass:{' '}
                      <code className="text-foreground font-semibold">
                        {user.passwordDemo}
                      </code>
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-5 text-[11px] text-muted-foreground text-center">
            Wilayah Demo: Makassar • Gowa • Maros • Takalar (WITA)
          </div>
        </Card>
      </div>
    </div>
  );
}
