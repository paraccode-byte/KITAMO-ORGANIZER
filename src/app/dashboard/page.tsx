'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  CalendarDays,
  CalendarClock,
  CheckCircle2,
  Activity,
  Users,
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Store,
  Pin,
  AlertTriangle,
  Plus,
  Clock,
  MapPin,
  ArrowRight,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  EventPriorityBadge,
  EventStatusBadge,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import {
  MonthlyCashflowChart,
  MonthlyProfitLineChart,
  CategoryBreakdownChart,
  PaymentStatusChart,
} from '@/components/charts/DashboardCharts';
import { useKitamo } from '@/features/auth/KitamoContext';
import { calculateGlobalFinance } from '@/services/financeService';
import { detectAllCrewConflicts } from '@/services/crewConflictService';
import {
  formatCompactRupiah,
  formatDateID,
  formatDateTimeID,
  formatRupiah,
} from '@/utils/format';

export default function DashboardPage() {
  const { db, hasPermission } = useKitamo();
  const [periodFilter, setPeriodFilter] = useState<'all' | '3m' | '6m'>('all');

  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt),
    [db.events]
  );
  const activeClients = useMemo(
    () => db.clients.filter((c) => !c.deletedAt),
    [db.clients]
  );
  const clientMap = useMemo(
    () => new Map(activeClients.map((c) => [c.id, c])),
    [activeClients]
  );

  const finance = useMemo(() => calculateGlobalFinance(db), [db]);

  const conflicts = useMemo(
    () => detectAllCrewConflicts(db.crewAssignments, db.events, db.crew),
    [db.crewAssignments, db.events, db.crew]
  );

  const filteredMonthlySeries = useMemo(() => {
    if (periodFilter === '3m') return finance.monthlySeries.slice(-3);
    if (periodFilter === '6m') return finance.monthlySeries.slice(-6);
    return finance.monthlySeries;
  }, [finance.monthlySeries, periodFilter]);

  const stats = useMemo(() => {
    const totalEvents = activeEvents.length;
    const upcomingEvents = activeEvents.filter((e) =>
      ['Inquiry', 'Deal', 'Persiapan'].includes(e.status)
    ).length;
    const ongoingEvents = activeEvents.filter(
      (e) => e.status === 'Berlangsung'
    ).length;
    const completedEvents = activeEvents.filter(
      (e) => e.status === 'Selesai'
    ).length;

    return {
      totalEvents,
      upcomingEvents,
      ongoingEvents,
      completedEvents,
      totalClients: activeClients.length,
    };
  }, [activeEvents, activeClients]);

  const upcomingSchedule = useMemo(() => {
    return activeEvents
      .filter((e) => e.status !== 'Selesai' && e.status !== 'Dibatalkan')
      .sort((a, b) => a.eventDate.localeCompare(b.eventDate))
      .slice(0, 5);
  }, [activeEvents]);

  const pinnedPriorityEvents = useMemo(() => {
    const rank = { High: 0, Medium: 1, Low: 2 };
    return activeEvents
      .filter((e) => e.isPinned && e.status !== 'Dibatalkan')
      .sort((a, b) => rank[a.priority] - rank[b.priority])
      .slice(0, 5);
  }, [activeEvents]);

  return (
    <AppShell
      title="Dashboard Operasional"
      subtitle="Ringkasan real-time event, keuangan, vendor, dan crew dari penyimpanan lokal."
      requiredPermission="dashboard.view"
      actions={
        <>
          {hasPermission('events.create') && (
            <Link href="/events/new">
              <Button variant="sage" leftIcon={<Plus className="h-4 w-4" />}>
                Tambah Event
              </Button>
            </Link>
          )}
        </>
      }
    >
      {/* Crew Conflict Alert Banner */}
      {conflicts.length > 0 && (
        <div className="mb-6 rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-200">
                Terdeteksi {conflicts.length} Bentrok Jadwal Crew
              </h3>
              <p className="text-xs text-amber-800 dark:text-amber-300 mt-0.5">
                {conflicts[0].crewName} ditugaskan di &ldquo;{conflicts[0].eventAName}&rdquo; ({conflicts[0].timeA}) dan &ldquo;{conflicts[0].eventBName}&rdquo; ({conflicts[0].timeB}) pada {formatDateID(conflicts[0].date)}.
              </p>
            </div>
          </div>
          <Link href="/crew/schedule" className="shrink-0">
            <Button size="sm" variant="outline">
              Tinjau Jadwal Crew
            </Button>
          </Link>
        </div>
      )}

      {/* 10 Key Stat Cards */}
      <section className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3 sm:gap-4 mb-6">
        <StatCard
          label="Total Event"
          value={stats.totalEvents}
          subtitle="Seluruh event aktif"
          icon={<CalendarDays className="h-4 w-4" />}
          tone="sage"
        />
        <StatCard
          label="Event Mendatang"
          value={stats.upcomingEvents}
          subtitle="Inquiry, Deal & Persiapan"
          icon={<CalendarClock className="h-4 w-4" />}
        />
        <StatCard
          label="Event Berlangsung"
          value={stats.ongoingEvents}
          subtitle="Sedang berjalan"
          icon={<Activity className="h-4 w-4" />}
          tone="warning"
        />
        <StatCard
          label="Event Selesai"
          value={stats.completedEvents}
          subtitle="Terlaksana sukses"
          icon={<CheckCircle2 className="h-4 w-4" />}
          tone="good"
        />
        <StatCard
          label="Total Klien"
          value={stats.totalClients}
          subtitle="Database master klien"
          icon={<Users className="h-4 w-4" />}
        />

        {hasPermission('finance.view') && (
          <>
            <StatCard
              label="Total Pemasukan"
              value={formatCompactRupiah(finance.totalIncome)}
              subtitle={formatRupiah(finance.totalIncome)}
              icon={<TrendingUp className="h-4 w-4" />}
              tone="good"
            />
            <StatCard
              label="Total Pengeluaran"
              value={formatCompactRupiah(finance.totalExpenses)}
              subtitle={formatRupiah(finance.totalExpenses)}
              icon={<TrendingDown className="h-4 w-4" />}
              tone="warning"
            />
            <StatCard
              label="Estimasi Keuntungan"
              value={formatCompactRupiah(finance.estimatedProfit)}
              subtitle={`Aktual: ${formatCompactRupiah(finance.actualProfit)}`}
              icon={<Wallet className="h-4 w-4" />}
              tone="sage"
            />
            <StatCard
              label="Piutang Klien"
              value={formatCompactRupiah(finance.totalReceivables)}
              subtitle={formatRupiah(finance.totalReceivables)}
              icon={<Receipt className="h-4 w-4" />}
              tone="critical"
            />
            <StatCard
              label="Vendor Belum Lunas"
              value={formatCompactRupiah(finance.totalUnpaidVendors)}
              subtitle={`Honor crew sisa: ${formatCompactRupiah(finance.totalUnpaidCrewHonor)}`}
              icon={<Store className="h-4 w-4" />}
              tone="warning"
            />
          </>
        )}
      </section>

      {/* Filter Row above charts */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <h2 className="text-sm font-semibold text-foreground">
          Analitik & Visualisasi Operasional
        </h2>
        <div className="inline-flex items-center rounded-xl border border-border bg-surface p-1 text-xs">
          {[
            { id: 'all', label: 'Semua Periode' },
            { id: '6m', label: '6 Bulan Terakhir' },
            { id: '3m', label: '3 Bulan Terakhir' },
          ].map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setPeriodFilter(opt.id as 'all' | '3m' | '6m')}
              className={`px-3 py-1.5 rounded-lg font-medium transition-colors ${
                periodFilter === opt.id
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Charts Grid */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4 sm:gap-5 mb-6">
        <MonthlyCashflowChart data={filteredMonthlySeries} />
        <MonthlyProfitLineChart data={filteredMonthlySeries} />
        <CategoryBreakdownChart data={finance.categoryBreakdown} />
        <PaymentStatusChart data={finance.paymentStatusBreakdown} />
      </section>

      {/* Operational Widgets Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
        {/* Compact Calendar / Nearest Events */}
        <Card>
          <CardHeader
            title="Kalender Ringkas Event Terdekat"
            subtitle="Jadwal operasional yang akan datang"
            action={
              <Link
                href="/calendar"
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                Kalender <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {upcomingSchedule.length === 0 ? (
            <EmptyState
              title="Tidak ada event mendatang"
              description="Semua event telah selesai atau belum dijadwalkan."
            />
          ) : (
            <div className="space-y-2.5">
              {upcomingSchedule.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.id}`}
                  className="block p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-cream/40 dark:hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="font-semibold text-sm text-foreground line-clamp-1">
                      {ev.name}
                    </div>
                    <EventStatusBadge status={ev.status} />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    {clientMap.get(ev.clientId)?.name ?? 'Tanpa Klien'}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted-foreground mt-2">
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      {formatDateID(ev.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      {ev.startTime}–{ev.endTime}
                    </span>
                  </div>
                  <div className="flex items-center gap-1 text-[11px] text-muted-foreground mt-1 truncate">
                    <MapPin className="h-3 w-3 shrink-0" />
                    <span className="truncate">{ev.venue}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Pinned Priority Events */}
        <Card>
          <CardHeader
            title="Event Prioritas (Pinned)"
            subtitle="Event yang disematkan untuk perhatian utama"
            action={
              <Link
                href="/events"
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                Semua Event <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {pinnedPriorityEvents.length === 0 ? (
            <EmptyState
              title="Belum ada event yang di-pin"
              description="Sematkan event dari halaman Manajemen Event agar tampil di sini."
            />
          ) : (
            <div className="space-y-2.5">
              {pinnedPriorityEvents.map((ev) => (
                <Link
                  key={ev.id}
                  href={`/events/${ev.id}`}
                  className="block p-3 rounded-xl border border-border hover:border-primary/50 hover:bg-cream/40 dark:hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-1.5 min-w-0">
                      <Pin className="h-3.5 w-3.5 text-primary shrink-0 fill-primary/20" />
                      <span className="font-semibold text-sm text-foreground truncate">
                        {ev.name}
                      </span>
                    </div>
                    <EventPriorityBadge priority={ev.priority} />
                  </div>
                  <div className="flex items-center justify-between text-xs text-muted-foreground mt-2">
                    <span>{formatDateID(ev.eventDate)}</span>
                    <EventStatusBadge status={ev.status} />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </Card>

        {/* Recent Activities */}
        <Card>
          <CardHeader
            title="Aktivitas Terbaru"
            subtitle="Jejak perubahan operasional tim"
            action={
              <Link
                href="/activity"
                className="text-xs font-medium text-primary hover:underline inline-flex items-center gap-1"
              >
                Log Lengkap <ArrowRight className="h-3 w-3" />
              </Link>
            }
          />
          {db.activities.length === 0 ? (
            <EmptyState
              title="Belum ada aktivitas"
              description="Aktivitas operasional akan tercatat otomatis."
            />
          ) : (
            <div className="space-y-3">
              {db.activities.slice(0, 6).map((act) => (
                <div
                  key={act.id}
                  className="flex items-start gap-2.5 pb-3 border-b border-border/70 last:border-none last:pb-0"
                >
                  <div className="h-7 w-7 rounded-lg bg-primary/10 text-primary text-[11px] font-bold flex items-center justify-center shrink-0 mt-0.5">
                    {act.userName
                      .split(' ')
                      .slice(0, 2)
                      .map((w) => w[0])
                      .join('')}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-xs text-foreground leading-relaxed">
                      {act.description}
                    </p>
                    <div className="text-[11px] text-muted-foreground mt-1 flex items-center gap-2 flex-wrap">
                      <span className="font-medium text-foreground/80">
                        {act.userName}
                      </span>
                      <span>•</span>
                      <span>{formatDateTimeID(act.timestamp)}</span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </Card>
      </section>
    </AppShell>
  );
}
