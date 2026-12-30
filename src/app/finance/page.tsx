'use client';

import React, { useMemo } from 'react';
import Link from 'next/link';
import {
  TrendingUp,
  TrendingDown,
  Wallet,
  Receipt,
  Store,
  UserCheck,
  Info,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { StatCard } from '@/components/shared/StatCard';
import { Card, CardHeader } from '@/components/ui/Card';
import { PaymentStatusBadge } from '@/components/ui/Badge';
import {
  MonthlyCashflowChart,
  MonthlyProfitLineChart,
} from '@/components/charts/DashboardCharts';
import { FinanceSubNav } from '@/features/finance/FinanceSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import {
  calculateEventFinance,
  calculateGlobalFinance,
} from '@/services/financeService';
import { formatCompactRupiah, formatDateID, formatRupiah } from '@/utils/format';

export default function FinanceOverviewPage() {
  const { db } = useKitamo();
  const finance = useMemo(() => calculateGlobalFinance(db), [db]);

  const eventSummaries = useMemo(() => {
    return db.events
      .filter((e) => !e.deletedAt && e.status !== 'Dibatalkan')
      .map((ev) => ({
        event: ev,
        summary: calculateEventFinance(
          ev,
          db.clientPayments,
          db.expenses,
          db.eventVendors,
          db.vendorPayments,
          db.crewAssignments,
          db.crewPayments
        ),
      }))
      .sort((a, b) => b.summary.remainingReceivable - a.summary.remainingReceivable);
  }, [db]);

  return (
    <AppShell
      title="Keuangan & Arus Kas"
      subtitle="Ringkasan pemasukan klien, pengeluaran aktual, piutang, dan profitabilitas event."
      requiredPermission="finance.view"
      breadcrumbs={[{ label: 'Keuangan' }]}
    >
      <FinanceSubNav />

      <div className="grid grid-cols-2 lg:grid-cols-6 gap-3 mb-6">
        <StatCard
          label="Total Pemasukan"
          value={formatCompactRupiah(finance.totalIncome)}
          subtitle={formatRupiah(finance.totalIncome)}
          icon={<TrendingUp className="h-4 w-4" />}
          tone="good"
        />
        <StatCard
          label="Pengeluaran Aktual"
          value={formatCompactRupiah(finance.totalExpenses)}
          subtitle={formatRupiah(finance.totalExpenses)}
          icon={<TrendingDown className="h-4 w-4" />}
          tone="warning"
        />
        <StatCard
          label="Profit Aktual"
          value={formatCompactRupiah(finance.actualProfit)}
          subtitle={formatRupiah(finance.actualProfit)}
          icon={<Wallet className="h-4 w-4" />}
          tone="sage"
        />
        <StatCard
          label="Estimasi Profit"
          value={formatCompactRupiah(finance.estimatedProfit)}
          subtitle="Kontrak - Estimasi Biaya"
          icon={<Wallet className="h-4 w-4" />}
        />
        <StatCard
          label="Piutang Klien"
          value={formatCompactRupiah(finance.totalReceivables)}
          subtitle={formatRupiah(finance.totalReceivables)}
          icon={<Receipt className="h-4 w-4" />}
          tone="critical"
        />
        <StatCard
          label="Hutang Vendor & Crew"
          value={formatCompactRupiah(
            finance.totalUnpaidVendors + finance.totalUnpaidCrewHonor
          )}
          subtitle={`Vendor: ${formatCompactRupiah(finance.totalUnpaidVendors)}`}
          icon={<Store className="h-4 w-4" />}
          tone="warning"
        />
      </div>

      {/* Accounting Assumption Notice */}
      <div className="mb-6 rounded-2xl border border-border bg-cream/50 dark:bg-muted/20 p-4 flex items-start gap-3 text-xs text-muted-foreground">
        <Info className="h-4 w-4 text-primary shrink-0 mt-0.5" />
        <div>
          <strong className="text-foreground">Metode Kalkulasi Profit Konsisten:</strong>{' '}
          Pemasukan hanya menghitung pembayaran klien berstatus aktif (transaksi dibatalkan tidak dihitung). Pengeluaran aktual menggabungkan pengeluaran umum, pembayaran vendor, dan honor crew tanpa penghitungan ganda.
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 mb-6">
        <MonthlyCashflowChart data={finance.monthlySeries} />
        <MonthlyProfitLineChart data={finance.monthlySeries} />
      </div>

      <Card noPadding className="overflow-hidden">
        <div className="p-5 pb-3">
          <CardHeader
            title="Rekap Keuangan & Piutang per Event"
            subtitle="Diurutkan berdasarkan sisa piutang terbesar"
            className="mb-0"
          />
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-y border-border">
              <tr>
                <th className="px-4 py-3">Event</th>
                <th className="px-4 py-3">Tanggal</th>
                <th className="px-4 py-3 text-right">Kontrak</th>
                <th className="px-4 py-3 text-right">Diterima</th>
                <th className="px-4 py-3 text-right">Sisa Piutang</th>
                <th className="px-4 py-3 text-right">Keluar Aktual</th>
                <th className="px-4 py-3 text-right">Profit Aktual</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {eventSummaries.map(({ event, summary }) => (
                <tr key={event.id} className="hover:bg-cream/30 dark:hover:bg-muted/20">
                  <td className="px-4 py-3">
                    <Link
                      href={`/events/${event.id}`}
                      className="font-semibold text-foreground hover:text-primary"
                    >
                      {event.name}
                    </Link>
                  </td>
                  <td className="px-4 py-3 text-xs whitespace-nowrap">
                    {formatDateID(event.eventDate)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    {formatRupiah(summary.contractPrice)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums text-status-good whitespace-nowrap">
                    {formatRupiah(summary.totalClientPaid)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-status-critical whitespace-nowrap">
                    {formatRupiah(summary.remainingReceivable)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                    {formatRupiah(summary.actualExpenses)}
                  </td>
                  <td className="px-4 py-3 text-right tabular-nums font-semibold text-primary whitespace-nowrap">
                    {formatRupiah(summary.actualProfit)}
                  </td>
                  <td className="px-4 py-3">
                    <PaymentStatusBadge status={summary.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </AppShell>
  );
}
