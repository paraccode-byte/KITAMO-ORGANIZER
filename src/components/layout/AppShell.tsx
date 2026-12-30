'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  CalendarDays,
  CalendarRange,
  Users,
  Wallet,
  Store,
  UserCheck,
  FileBarChart2,
  History,
  Settings,
  Menu,
  X,
  Search,
  Bell,
  Sun,
  Moon,
  LogOut,
  ChevronLeft,
  ChevronRight,
  AlertTriangle,
  ShieldAlert,
  Clock,
} from 'lucide-react';
import { BrandLogo } from '@/components/shared/BrandLogo';
import { GlobalSearchModal } from './GlobalSearchModal';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ROLE_LABELS } from '@/config/constants';
import type { PermissionKey } from '@/types';
import { detectAllCrewConflicts } from '@/services/crewConflictService';
import { formatDateTimeID } from '@/utils/format';

interface NavItem {
  label: string;
  href: string;
  icon: React.ReactNode;
  permission?: PermissionKey;
  matchPrefix?: string;
}

const NAV_ITEMS: NavItem[] = [
  {
    label: 'Dashboard',
    href: '/dashboard',
    icon: <LayoutDashboard className="h-4 w-4" />,
    permission: 'dashboard.view',
  },
  {
    label: 'Manajemen Event',
    href: '/events',
    icon: <CalendarDays className="h-4 w-4" />,
    permission: 'events.view',
    matchPrefix: '/events',
  },
  {
    label: 'Kalender Event',
    href: '/calendar',
    icon: <CalendarRange className="h-4 w-4" />,
    permission: 'events.view',
  },
  {
    label: 'Database Klien',
    href: '/clients',
    icon: <Users className="h-4 w-4" />,
    permission: 'clients.view',
    matchPrefix: '/clients',
  },
  {
    label: 'Keuangan',
    href: '/finance',
    icon: <Wallet className="h-4 w-4" />,
    permission: 'finance.view',
    matchPrefix: '/finance',
  },
  {
    label: 'Vendor',
    href: '/vendors',
    icon: <Store className="h-4 w-4" />,
    permission: 'vendors.view',
    matchPrefix: '/vendors',
  },
  {
    label: 'Crew & Jadwal',
    href: '/crew',
    icon: <UserCheck className="h-4 w-4" />,
    permission: 'crew.view',
    matchPrefix: '/crew',
  },
  {
    label: 'Laporan & Export',
    href: '/reports',
    icon: <FileBarChart2 className="h-4 w-4" />,
    permission: 'reports.view',
  },
  {
    label: 'Riwayat & Trash',
    href: '/activity',
    icon: <History className="h-4 w-4" />,
    permission: 'activity.view',
  },
  {
    label: 'Pengaturan',
    href: '/settings',
    icon: <Settings className="h-4 w-4" />,
    matchPrefix: '/settings',
  },
];

interface AppShellProps {
  children: React.ReactNode;
  title: string;
  subtitle?: string;
  breadcrumbs?: { label: string; href?: string }[];
  actions?: React.ReactNode;
  requiredPermission?: PermissionKey;
}

export function AppShell({
  children,
  title,
  subtitle,
  breadcrumbs,
  actions,
  requiredPermission,
}: AppShellProps) {
  const pathname = usePathname();
  const router = useRouter();
  const {
    db,
    isHydrated,
    currentUser,
    hasPermission,
    logout,
    toggleTheme,
  } = useKitamo();

  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  useEffect(() => {
    if (isHydrated && !currentUser) {
      router.replace('/login');
    }
  }, [isHydrated, currentUser, router]);

  // Ctrl+K shortcut for global search
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen(true);
      }
    };
    window.addEventListener('keydown', handler);
    return () => window.removeEventListener('keydown', handler);
  }, []);

  const visibleNav = useMemo(
    () =>
      NAV_ITEMS.filter(
        (item) => !item.permission || hasPermission(item.permission)
      ),
    [hasPermission]
  );

  const conflicts = useMemo(
    () =>
      detectAllCrewConflicts(
        db.crewAssignments,
        db.events,
        db.crew
      ),
    [db.crewAssignments, db.events, db.crew]
  );

  const recentNotifications = useMemo(() => {
    return db.activities.slice(0, 5);
  }, [db.activities]);

  if (!isHydrated || !currentUser) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center p-6">
        <div className="flex flex-col items-center gap-3 text-center">
          <BrandLogo size="lg" showText={false} />
          <div className="text-sm font-medium text-muted-foreground">
            Memuat KITAMO ORGANIZER...
          </div>
        </div>
      </div>
    );
  }

  const isForbidden =
    requiredPermission && !hasPermission(requiredPermission);

  return (
    <div className="min-h-screen flex bg-background text-foreground">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden lg:flex flex-col shrink-0 border-r border-border bg-surface transition-all duration-200 sticky top-0 h-screen ${
          sidebarCollapsed ? 'w-[76px]' : 'w-64'
        }`}
      >
        <div className="h-16 px-4 flex items-center justify-between border-b border-border">
          <Link href="/dashboard" className="min-w-0">
            <BrandLogo
              size="sm"
              showText={!sidebarCollapsed}
              logoUrlOverride={db.settings.logoUrl}
              appNameOverride={db.settings.appName}
            />
          </Link>
          <button
            type="button"
            onClick={() => setSidebarCollapsed((c) => !c)}
            className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
            aria-label={sidebarCollapsed ? 'Perluas sidebar' : 'Ciutkan sidebar'}
          >
            {sidebarCollapsed ? (
              <ChevronRight className="h-4 w-4" />
            ) : (
              <ChevronLeft className="h-4 w-4" />
            )}
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto p-3 space-y-1">
          {visibleNav.map((item) => {
            const isActive = item.matchPrefix
              ? pathname.startsWith(item.matchPrefix)
              : pathname === item.href;
            return (
              <Link
                key={item.href}
                href={item.href}
                title={sidebarCollapsed ? item.label : undefined}
                className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                  isActive
                    ? 'bg-primary text-primary-foreground shadow-xs'
                    : 'text-muted-foreground hover:text-foreground hover:bg-cream/60 dark:hover:bg-muted/60'
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                {!sidebarCollapsed && (
                  <span className="truncate">{item.label}</span>
                )}
              </Link>
            );
          })}
        </nav>

        <div className="p-3 border-t border-border">
          <div
            className={`flex items-center gap-2.5 p-2 rounded-xl bg-cream/60 dark:bg-muted/40 ${
              sidebarCollapsed ? 'justify-center' : ''
            }`}
          >
            <div className="h-8 w-8 rounded-lg bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center shrink-0">
              {currentUser.avatarInitials || 'KO'}
            </div>
            {!sidebarCollapsed && (
              <div className="min-w-0 flex-1">
                <div className="text-xs font-semibold text-foreground truncate">
                  {currentUser.name}
                </div>
                <div className="text-[11px] text-muted-foreground truncate">
                  {ROLE_LABELS[currentUser.roleId]}
                </div>
              </div>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer Sidebar */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-black/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[85vw] bg-surface h-full flex flex-col border-r border-border z-10 shadow-2xl">
            <div className="h-16 px-4 flex items-center justify-between border-b border-border">
              <BrandLogo
                size="sm"
                logoUrlOverride={db.settings.logoUrl}
                appNameOverride={db.settings.appName}
              />
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 rounded-lg text-muted-foreground hover:bg-muted"
                aria-label="Tutup menu"
              >
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3 space-y-1">
              {visibleNav.map((item) => {
                const isActive = item.matchPrefix
                  ? pathname.startsWith(item.matchPrefix)
                  : pathname === item.href;
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-colors ${
                      isActive
                        ? 'bg-primary text-primary-foreground'
                        : 'text-muted-foreground hover:text-foreground hover:bg-muted/60'
                    }`}
                  >
                    {item.icon}
                    <span>{item.label}</span>
                  </Link>
                );
              })}
            </nav>
            <div className="p-3 border-t border-border">
              <button
                type="button"
                onClick={() => {
                  setMobileMenuOpen(false);
                  logout();
                  router.push('/login');
                }}
                className="w-full flex items-center gap-2.5 px-3 py-2.5 rounded-xl text-sm font-medium text-status-critical hover:bg-status-critical/10 transition-colors"
              >
                <LogOut className="h-4 w-4" />
                <span>Keluar Demo</span>
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content Column */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Navigation Bar */}
        <header className="sticky top-0 z-30 h-16 bg-surface/90 backdrop-blur-md border-b border-border px-4 sm:px-6 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 rounded-xl border border-border text-foreground hover:bg-muted"
              aria-label="Buka menu navigasi"
            >
              <Menu className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="flex items-center gap-2.5 h-10 px-3 sm:px-4 rounded-xl border border-border bg-cream/40 dark:bg-muted/30 text-sm text-muted-foreground hover:text-foreground hover:border-primary/40 transition-colors w-44 sm:w-72 md:w-80 text-left"
            >
              <Search className="h-4 w-4 shrink-0" />
              <span className="truncate flex-1">Cari event, klien, vendor...</span>
              <kbd className="hidden sm:inline-flex text-[10px] font-medium px-1.5 py-0.5 rounded bg-surface border border-border">
                Ctrl K
              </kbd>
            </button>
          </div>

          <div className="flex items-center gap-2">
            {/* Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              className="h-10 w-10 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
              aria-label="Ubah tema terang atau gelap"
              title={
                db.settings.theme === 'dark'
                  ? 'Aktifkan Light Mode'
                  : 'Aktifkan Dark Mode'
              }
            >
              {db.settings.theme === 'dark' ? (
                <Sun className="h-4 w-4" />
              ) : (
                <Moon className="h-4 w-4" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setNotifOpen((o) => !o);
                  setProfileOpen(false);
                }}
                className="relative h-10 w-10 rounded-xl border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                aria-label="Notifikasi"
              >
                <Bell className="h-4 w-4" />
                {conflicts.length > 0 && (
                  <span className="absolute -top-1 -right-1 h-4 min-w-[16px] px-1 rounded-full bg-status-critical text-white text-[10px] font-bold flex items-center justify-center">
                    {conflicts.length}
                  </span>
                )}
              </button>

              {notifOpen && (
                <div className="absolute right-0 mt-2 w-80 sm:w-96 rounded-2xl border border-border bg-surface shadow-xl p-3 z-50">
                  <div className="flex items-center justify-between pb-2 mb-2 border-b border-border">
                    <span className="text-xs font-semibold text-foreground">
                      Notifikasi & Peringatan
                    </span>
                    <button
                      type="button"
                      onClick={() => setNotifOpen(false)}
                      className="text-xs text-muted-foreground hover:text-foreground"
                    >
                      Tutup
                    </button>
                  </div>
                  {conflicts.length > 0 && (
                    <Link
                      href="/crew/schedule"
                      onClick={() => setNotifOpen(false)}
                      className="flex items-start gap-2.5 p-2.5 rounded-xl bg-status-warning/15 text-amber-900 dark:text-amber-200 mb-2 hover:bg-status-warning/25 transition-colors"
                    >
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <div className="text-xs">
                        <div className="font-semibold">
                          {conflicts.length} Jadwal Crew Bentrok
                        </div>
                        <div className="opacity-85 mt-0.5">
                          Klik untuk meninjau konflik penugasan di Jadwal Crew.
                        </div>
                      </div>
                    </Link>
                  )}
                  <div className="space-y-1.5 max-h-60 overflow-y-auto">
                    {recentNotifications.map((act) => (
                      <div
                        key={act.id}
                        className="p-2 rounded-xl hover:bg-muted/40 text-xs"
                      >
                        <div className="font-medium text-foreground">
                          {act.description}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-0.5 flex items-center gap-1">
                          <Clock className="h-3 w-3" />
                          {formatDateTimeID(act.timestamp)}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* User Profile Menu */}
            <div className="relative">
              <button
                type="button"
                onClick={() => {
                  setProfileOpen((o) => !o);
                  setNotifOpen(false);
                }}
                className="flex items-center gap-2.5 h-10 pl-2 pr-3 rounded-xl border border-border hover:bg-muted transition-colors"
              >
                <div className="h-7 w-7 rounded-lg bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                  {currentUser.avatarInitials || 'KO'}
                </div>
                <div className="hidden sm:block text-left">
                  <div className="text-xs font-semibold text-foreground leading-tight">
                    {currentUser.name}
                  </div>
                  <div className="text-[10px] text-muted-foreground leading-tight">
                    {ROLE_LABELS[currentUser.roleId]}
                  </div>
                </div>
              </button>

              {profileOpen && (
                <div className="absolute right-0 mt-2 w-56 rounded-2xl border border-border bg-surface shadow-xl p-2 z-50 text-sm">
                  <div className="px-3 py-2 border-b border-border mb-1">
                    <div className="font-semibold text-foreground text-xs">
                      {currentUser.name}
                    </div>
                    <div className="text-[11px] text-muted-foreground">
                      {currentUser.email}
                    </div>
                  </div>
                  <Link
                    href="/settings"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs hover:bg-muted transition-colors"
                  >
                    <Settings className="h-3.5 w-3.5" />
                    Pengaturan Profil
                  </Link>
                  <button
                    type="button"
                    onClick={() => {
                      setProfileOpen(false);
                      logout();
                      router.push('/login');
                    }}
                    className="w-full flex items-center gap-2 px-3 py-2 rounded-xl text-xs text-status-critical hover:bg-status-critical/10 transition-colors"
                  >
                    <LogOut className="h-3.5 w-3.5" />
                    Logout Demo
                  </button>
                </div>
              )}
            </div>
          </div>
        </header>

        {/* Page Header + Content */}
        <main className="flex-1 px-4 sm:px-6 py-5 max-w-[1440px] w-full mx-auto">
          {/* Breadcrumbs */}
          {breadcrumbs && breadcrumbs.length > 0 && (
            <nav
              aria-label="Breadcrumb"
              className="flex items-center gap-1.5 text-xs text-muted-foreground mb-2 flex-wrap"
            >
              <Link href="/dashboard" className="hover:text-foreground">
                Beranda
              </Link>
              {breadcrumbs.map((b, idx) => (
                <React.Fragment key={idx}>
                  <span>/</span>
                  {b.href ? (
                    <Link href={b.href} className="hover:text-foreground">
                      {b.label}
                    </Link>
                  ) : (
                    <span className="text-foreground font-medium">
                      {b.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          )}

          {/* Page Title & Action Row */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6">
            <div>
              <h1 className="text-xl sm:text-2xl font-bold text-foreground tracking-tight">
                {title}
              </h1>
              {subtitle && (
                <p className="text-xs sm:text-sm text-muted-foreground mt-0.5">
                  {subtitle}
                </p>
              )}
            </div>
            {actions && (
              <div className="flex flex-wrap items-center gap-2">{actions}</div>
            )}
          </div>

          {isForbidden ? (
            <div className="rounded-2xl border border-border bg-surface p-8 text-center max-w-lg mx-auto my-8">
              <div className="p-3 rounded-2xl bg-status-critical/10 text-status-critical inline-flex mb-3">
                <ShieldAlert className="h-8 w-8" />
              </div>
              <h2 className="text-lg font-semibold text-foreground">
                Akses Dibatasi (Simulasi Role)
              </h2>
              <p className="text-sm text-muted-foreground mt-1.5">
                Akun Anda ({ROLE_LABELS[currentUser.roleId]}) tidak memiliki izin{' '}
                <code className="text-xs bg-muted px-1.5 py-0.5 rounded">
                  {requiredPermission}
                </code>{' '}
                untuk mengakses halaman ini.
              </p>
              <Link
                href="/dashboard"
                className="inline-flex items-center justify-center mt-5 px-4 py-2 rounded-xl bg-primary text-primary-foreground text-sm font-medium"
              >
                Kembali ke Dashboard
              </Link>
            </div>
          ) : (
            children
          )}
        </main>
      </div>

      <GlobalSearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        query={searchQuery}
        onQueryChange={setSearchQuery}
      />
    </div>
  );
}
