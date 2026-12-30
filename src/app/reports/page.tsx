'use client';

import React, { useMemo, useState } from 'react';
import { Download, FileSpreadsheet, FileText } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { EVENT_CATEGORIES, EVENT_STATUSES } from '@/config/constants';
import { calculateEventFinance } from '@/services/financeService';
import {
  exportToCSV,
  exportToPDF,
  exportToXLSX,
  type ExportPayload,
} from '@/services/exportService';
import { formatDateID, formatRupiah } from '@/utils/format';

type ReportModule =
  | 'events'
  | 'clients'
  | 'finance'
  | 'vendors'
  | 'crew'
  | 'payments'
  | 'profit';

export default function ReportsPage() {
  const { db, hasPermission } = useKitamo();

  const [reportType, setReportType] = useState<ReportModule>('events');
  const [monthFilter, setMonthFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');

  const payload = useMemo<ExportPayload>(() => {
    const clientMap = new Map(db.clients.map((c) => [c.id, c]));
    const eventMap = new Map(db.events.map((e) => [e.id, e]));
    const vendorMap = new Map(db.vendors.map((v) => [v.id, v]));
    const crewMap = new Map(db.crew.map((c) => [c.id, c]));

    const periodLabel = monthFilter ? `Bulan ${monthFilter}` : 'Semua Periode';

    if (reportType === 'events' || reportType === 'profit' || reportType === 'finance') {
      const filteredEvents = db.events.filter((e) => {
        if (e.deletedAt) return false;
        if (monthFilter && !e.eventDate.startsWith(monthFilter)) return false;
        if (statusFilter && e.status !== statusFilter) return false;
        if (categoryFilter && e.category !== categoryFilter) return false;
        return true;
      });

      const rows = filteredEvents.map((ev) => {
        const fin = calculateEventFinance(
          ev,
          db.clientPayments,
          db.expenses,
          db.eventVendors,
          db.vendorPayments,
          db.crewAssignments,
          db.crewPayments
        );
        return {
          tanggal: formatDateID(ev.eventDate),
          nama: ev.name,
          kategori: ev.category,
          klien: clientMap.get(ev.clientId)?.name ?? '-',
          status: ev.status,
          kontrak: fin.contractPrice,
          diterima: fin.totalClientPaid,
          piutang: fin.remainingReceivable,
          pengeluaran: fin.actualExpenses,
          profitAktual: fin.actualProfit,
        };
      });

      const sumKontrak = rows.reduce((s, r) => s + Number(r.kontrak), 0);
      const sumDiterima = rows.reduce((s, r) => s + Number(r.diterima), 0);
      const sumPiutang = rows.reduce((s, r) => s + Number(r.piutang), 0);
      const sumKeluar = rows.reduce((s, r) => s + Number(r.pengeluaran), 0);
      const sumProfit = rows.reduce((s, r) => s + Number(r.profitAktual), 0);

      const titleMap = {
        events: 'Laporan Operasional Event',
        finance: 'Laporan Keuangan Per Event',
        profit: 'Laporan Profitabilitas Event',
      };

      return {
        title: titleMap[reportType],
        filename: `kitamo-${reportType}-${monthFilter || 'all'}`,
        periodLabel,
        columns: [
          { header: 'Tanggal', key: 'tanggal' },
          { header: 'Nama Event', key: 'nama' },
          { header: 'Kategori', key: 'kategori' },
          { header: 'Klien', key: 'klien' },
          { header: 'Status', key: 'status' },
          { header: 'Kontrak', key: 'kontrak', isCurrency: true },
          { header: 'Diterima', key: 'diterima', isCurrency: true },
          { header: 'Piutang', key: 'piutang', isCurrency: true },
          { header: 'Pengeluaran', key: 'pengeluaran', isCurrency: true },
          { header: 'Profit Aktual', key: 'profitAktual', isCurrency: true },
        ],
        rows,
        summaryRows: [
          { label: 'Jumlah Event', value: String(rows.length) },
          { label: 'Total Nilai Kontrak', value: formatRupiah(sumKontrak) },
          { label: 'Total Diterima', value: formatRupiah(sumDiterima) },
          { label: 'Total Piutang', value: formatRupiah(sumPiutang) },
          { label: 'Total Pengeluaran Aktual', value: formatRupiah(sumKeluar) },
          { label: 'Total Profit Aktual', value: formatRupiah(sumProfit) },
        ],
      };
    }

    if (reportType === 'clients') {
      const rows = db.clients
        .filter((c) => !c.deletedAt)
        .map((c) => {
          const evs = db.events.filter(
            (e) =>
              !e.deletedAt &&
              e.clientId === c.id &&
              e.status !== 'Dibatalkan' &&
              (!monthFilter || e.eventDate.startsWith(monthFilter))
          );
          const totalContract = evs.reduce((s, e) => s + e.contractPrice, 0);
          const totalPaid = db.clientPayments
            .filter(
              (p) =>
                !p.deletedAt &&
                p.status === 'active' &&
                p.clientId === c.id &&
                evs.some((e) => e.id === p.eventId)
            )
            .reduce((s, p) => s + p.amount, 0);
          return {
            nama: c.name,
            telepon: c.phone,
            alamat: c.address,
            jumlahEvent: evs.length,
            totalKontrak: totalContract,
            terbayar: totalPaid,
            sisa: Math.max(0, totalContract - totalPaid),
          };
        });
      return {
        title: 'Laporan Database Klien & Piutang',
        filename: `kitamo-clients-${monthFilter || 'all'}`,
        periodLabel,
        columns: [
          { header: 'Nama Klien', key: 'nama' },
          { header: 'Telepon', key: 'telepon' },
          { header: 'Alamat', key: 'alamat' },
          { header: 'Event', key: 'jumlahEvent' },
          { header: 'Total Kontrak', key: 'totalKontrak', isCurrency: true },
          { header: 'Terbayar', key: 'terbayar', isCurrency: true },
          { header: 'Sisa Piutang', key: 'sisa', isCurrency: true },
        ],
        rows,
      };
    }

    if (reportType === 'vendors') {
      const rows = db.eventVendors
        .filter((ev) => !ev.deletedAt)
        .filter((ev) => {
          const eventObj = eventMap.get(ev.eventId);
          if (!eventObj || eventObj.deletedAt) return false;
          if (monthFilter && !eventObj.eventDate.startsWith(monthFilter))
            return false;
          return true;
        })
        .map((ev) => {
          const v = vendorMap.get(ev.vendorId);
          const eventObj = eventMap.get(ev.eventId);
          const paid = db.vendorPayments
            .filter(
              (vp) =>
                !vp.deletedAt &&
                vp.status === 'active' &&
                vp.eventVendorId === ev.id
            )
            .reduce((s, vp) => s + vp.amount, 0);
          return {
            vendor: v?.name ?? ev.vendorId,
            kategori: v?.category ?? '-',
            event: eventObj?.name ?? ev.eventId,
            status: ev.usageType,
            modal: ev.costPrice,
            jual: ev.sellPrice,
            margin: ev.sellPrice - ev.costPrice,
            dibayar: paid,
            sisa: Math.max(0, ev.costPrice - paid),
          };
        });
      return {
        title: 'Laporan Penugasan & Tagihan Vendor',
        filename: `kitamo-vendors-${monthFilter || 'all'}`,
        periodLabel,
        columns: [
          { header: 'Vendor', key: 'vendor' },
          { header: 'Kategori', key: 'kategori' },
          { header: 'Event', key: 'event' },
          { header: 'Status', key: 'status' },
          { header: 'Harga Modal', key: 'modal', isCurrency: true },
          { header: 'Harga Jual', key: 'jual', isCurrency: true },
          { header: 'Margin', key: 'margin', isCurrency: true },
          { header: 'Dibayar', key: 'dibayar', isCurrency: true },
          { header: 'Belum Lunas', key: 'sisa', isCurrency: true },
        ],
        rows,
      };
    }

    if (reportType === 'crew') {
      const rows = db.crewAssignments
        .filter(
          (ca) =>
            !ca.deletedAt && (!monthFilter || ca.date.startsWith(monthFilter))
        )
        .map((ca) => {
          const cr = crewMap.get(ca.crewId);
          const ev = eventMap.get(ca.eventId);
          const paid = db.crewPayments
            .filter(
              (cp) =>
                !cp.deletedAt &&
                cp.status === 'active' &&
                cp.crewAssignmentId === ca.id
            )
            .reduce((s, p) => s + p.amount, 0);
          const att = db.attendance.find(
            (a) => !a.deletedAt && a.crewAssignmentId === ca.id
          );
          return {
            tanggal: formatDateID(ca.date),
            crew: cr?.name ?? ca.crewId,
            role: ca.roleOnEvent,
            event: ev?.name ?? ca.eventId,
            jam: `${ca.startTime}-${ca.endTime}`,
            absensi: att?.status ?? 'Belum Absen',
            honor: ca.honor,
            dibayar: paid,
            sisa: Math.max(0, ca.honor - paid),
          };
        });
      return {
        title: 'Laporan Penugasan, Absensi & Honor Crew',
        filename: `kitamo-crew-${monthFilter || 'all'}`,
        periodLabel,
        columns: [
          { header: 'Tanggal', key: 'tanggal' },
          { header: 'Crew', key: 'crew' },
          { header: 'Role', key: 'role' },
          { header: 'Event', key: 'event' },
          { header: 'Jam', key: 'jam' },
          { header: 'Absensi', key: 'absensi' },
          { header: 'Honor', key: 'honor', isCurrency: true },
          { header: 'Dibayar', key: 'dibayar', isCurrency: true },
          { header: 'Sisa Honor', key: 'sisa', isCurrency: true },
        ],
        rows,
      };
    }

    // payments
    const rows = db.clientPayments
      .filter(
        (p) =>
          !p.deletedAt &&
          p.status === 'active' &&
          (!monthFilter || p.paymentDate.startsWith(monthFilter))
      )
      .map((p) => ({
        tanggal: formatDateID(p.paymentDate),
        referensi: p.reference,
        event: eventMap.get(p.eventId)?.name ?? p.eventId,
        klien: clientMap.get(p.clientId)?.name ?? p.clientId,
        jenis: p.paymentType,
        metode: p.method,
        nominal: p.amount,
      }));
    return {
      title: 'Laporan Transaksi Pembayaran Klien',
      filename: `kitamo-payments-${monthFilter || 'all'}`,
      periodLabel,
      columns: [
        { header: 'Tanggal', key: 'tanggal' },
        { header: 'Referensi', key: 'referensi' },
        { header: 'Event', key: 'event' },
        { header: 'Klien', key: 'klien' },
        { header: 'Jenis', key: 'jenis' },
        { header: 'Metode', key: 'metode' },
        { header: 'Nominal', key: 'nominal', isCurrency: true },
      ],
      rows,
    };
  }, [db, reportType, monthFilter, statusFilter, categoryFilter]);

  const handleExport = (type: 'csv' | 'xlsx' | 'pdf') => {
    if (payload.rows.length === 0) {
      toast.error('Tidak ada data untuk diexport sesuai filter saat ini.');
      return;
    }
    try {
      if (type === 'csv') exportToCSV(payload);
      if (type === 'xlsx') exportToXLSX(payload);
      if (type === 'pdf') exportToPDF(payload);
      toast.success(`Export ${type.toUpperCase()} berhasil diunduh.`);
    } catch (err) {
      console.error(err);
      toast.error(`Gagal melakukan export ${type.toUpperCase()}.`);
    }
  };

  return (
    <AppShell
      title="Laporan & Export Data"
      subtitle="Buat laporan terfilter dan unduh ke format CSV, Excel (XLSX), maupun PDF."
      requiredPermission="reports.view"
      breadcrumbs={[{ label: 'Laporan & Export' }]}
      actions={
        hasPermission('reports.export') && (
          <>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('csv')}
              leftIcon={<Download className="h-4 w-4" />}
            >
              Export CSV
            </Button>
            <Button
              variant="outline"
              size="sm"
              onClick={() => handleExport('xlsx')}
              leftIcon={<FileSpreadsheet className="h-4 w-4" />}
            >
              Export Excel
            </Button>
            <Button
              variant="sage"
              size="sm"
              onClick={() => handleExport('pdf')}
              leftIcon={<FileText className="h-4 w-4" />}
            >
              Export PDF
            </Button>
          </>
        )
      }
    >
      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <Select
            label="Modul Laporan"
            value={reportType}
            onChange={(e) => setReportType(e.target.value as ReportModule)}
            options={[
              { value: 'events', label: '1. Laporan Event' },
              { value: 'clients', label: '2. Laporan Klien' },
              { value: 'finance', label: '3. Laporan Keuangan' },
              { value: 'vendors', label: '4. Laporan Vendor' },
              { value: 'crew', label: '5. Laporan Crew & Honor' },
              { value: 'payments', label: '6. Laporan Pembayaran' },
              { value: 'profit', label: '7. Laporan Profit' },
            ]}
          />
          <Input
            label="Filter Bulan (Opsional)"
            type="month"
            value={monthFilter}
            onChange={(e) => setMonthFilter(e.target.value)}
          />
          <Select
            label="Status Event"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            placeholder="Semua Status"
            options={EVENT_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          <Select
            label="Kategori Event"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            placeholder="Semua Kategori"
            options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
        </div>
      </Card>

      {payload.summaryRows && payload.summaryRows.length > 0 && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 mb-5">
          {payload.summaryRows.map((s) => (
            <Card key={s.label} className="p-3.5">
              <div className="text-[11px] text-muted-foreground">{s.label}</div>
              <div className="text-sm font-bold text-foreground mt-1">
                {s.value}
              </div>
            </Card>
          ))}
        </div>
      )}

      <Card noPadding className="overflow-hidden">
        <div className="p-5 pb-3">
          <CardHeader
            title={payload.title}
            subtitle={`Menampilkan ${payload.rows.length} baris data (${payload.periodLabel})`}
            className="mb-0"
          />
        </div>
        {payload.rows.length === 0 ? (
          <div className="p-6">
            <EmptyState
              title="Belum ada data laporan"
              description="Ubah filter periode, status, atau modul untuk melihat data."
            />
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-y border-border">
                <tr>
                  {payload.columns.map((col) => (
                    <th
                      key={col.key}
                      className={`px-4 py-3 ${
                        col.isCurrency ? 'text-right' : 'text-left'
                      }`}
                    >
                      {col.header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payload.rows.map((row, idx) => (
                  <tr key={idx}>
                    {payload.columns.map((col) => (
                      <td
                        key={col.key}
                        className={`px-4 py-2.5 text-xs whitespace-nowrap ${
                          col.isCurrency
                            ? 'text-right tabular-nums font-medium'
                            : 'text-foreground'
                        }`}
                      >
                        {col.isCurrency
                          ? formatRupiah(Number(row[col.key] ?? 0))
                          : String(row[col.key] ?? '-')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
