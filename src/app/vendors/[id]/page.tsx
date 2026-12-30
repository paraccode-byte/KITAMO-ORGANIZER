'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone, Landmark } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge, PaymentStatusBadge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { getVendorPaymentStatus } from '@/services/financeService';
import { formatDateID, formatPercent, formatRupiah } from '@/utils/format';

export default function VendorDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { db } = useKitamo();

  const vendor = db.vendors.find((v) => v.id === params.id && !v.deletedAt);

  const assignments = useMemo(
    () =>
      db.eventVendors.filter(
        (ev) => !ev.deletedAt && ev.vendorId === params.id
      ),
    [db.eventVendors, params.id]
  );

  const payments = useMemo(
    () =>
      db.vendorPayments
        .filter((vp) => !vp.deletedAt && vp.vendorId === params.id)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [db.vendorPayments, params.id]
  );

  if (!vendor) {
    return (
      <AppShell
        title="Vendor Tidak Ditemukan"
        breadcrumbs={[
          { label: 'Vendor', href: '/vendors' },
          { label: 'Tidak Ditemukan' },
        ]}
      >
        <EmptyState
          title="Vendor tidak ditemukan"
          description="Data vendor tidak tersedia atau sudah dihapus."
          actionLabel="Kembali ke Daftar Vendor"
          onAction={() => router.push('/vendors')}
        />
      </AppShell>
    );
  }

  const totalCost = assignments
    .filter((a) => a.usageType !== 'Exclude')
    .reduce((s, a) => s + a.costPrice, 0);
  const totalSell = assignments
    .filter((a) => a.usageType !== 'Exclude')
    .reduce((s, a) => s + a.sellPrice, 0);
  const totalPaid = payments
    .filter((p) => p.status === 'active')
    .reduce((s, p) => s + p.amount, 0);
  const totalMargin = totalSell - totalCost;

  return (
    <AppShell
      title={vendor.name}
      subtitle={`${vendor.category} • ${vendor.isActive ? 'Aktif' : 'Nonaktif'}`}
      requiredPermission="vendors.view"
      breadcrumbs={[
        { label: 'Vendor', href: '/vendors' },
        { label: vendor.name },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <Card className="space-y-2.5 text-sm">
          <CardHeader title="Informasi & Rekening Vendor" />
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-primary" />
            <span>{vendor.phone}</span>
          </div>
          <div className="flex items-start gap-2">
            <Landmark className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <div>
              <div className="font-medium">
                {vendor.bankName} — {vendor.bankAccount}
              </div>
              <div className="text-xs text-muted-foreground">
                a.n. {vendor.bankAccountHolder}
              </div>
            </div>
          </div>
          {vendor.notes && (
            <p className="text-xs text-muted-foreground pt-2 border-t border-border">
              {vendor.notes}
            </p>
          )}
        </Card>

        <Card className="lg:col-span-2 grid grid-cols-2 sm:grid-cols-4 gap-3 items-center">
          <div className="p-3.5 rounded-xl bg-cream/50 dark:bg-muted/30">
            <div className="text-xs text-muted-foreground">Total Modal</div>
            <div className="text-lg font-bold mt-1">
              {formatRupiah(totalCost)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-cream/50 dark:bg-muted/30">
            <div className="text-xs text-muted-foreground">Total Harga Jual</div>
            <div className="text-lg font-bold mt-1">
              {formatRupiah(totalSell)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-primary/10">
            <div className="text-xs text-muted-foreground">Total Margin</div>
            <div className="text-lg font-bold text-primary mt-1">
              {formatRupiah(totalMargin)}
            </div>
          </div>
          <div className="p-3.5 rounded-xl bg-status-critical/10">
            <div className="text-xs text-muted-foreground">Belum Dibayar</div>
            <div className="text-lg font-bold text-status-critical mt-1">
              {formatRupiah(Math.max(0, totalCost - totalPaid))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader
            title={`Event Menggunakan Vendor (${assignments.length})`}
          />
          {assignments.length === 0 ? (
            <EmptyState
              title="Belum ada event"
              description="Vendor ini belum dipasangkan pada event manapun."
            />
          ) : (
            <div className="space-y-2.5">
              {assignments.map((a) => {
                const ev = db.events.find((e) => e.id === a.eventId);
                const paid = db.vendorPayments
                  .filter(
                    (vp) =>
                      !vp.deletedAt &&
                      vp.status === 'active' &&
                      vp.eventVendorId === a.id
                  )
                  .reduce((s, p) => s + p.amount, 0);
                const count = db.vendorPayments.filter(
                  (vp) =>
                    !vp.deletedAt &&
                    vp.status === 'active' &&
                    vp.eventVendorId === a.id
                ).length;
                const status = getVendorPaymentStatus(a.costPrice, paid, count);
                const margin = a.sellPrice - a.costPrice;
                return (
                  <div
                    key={a.id}
                    className="p-3 rounded-xl border border-border flex items-start justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/events/${a.eventId}`}
                        className="font-semibold text-sm text-foreground hover:text-primary"
                      >
                        {ev?.name ?? a.eventId}
                      </Link>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {a.usageType} • Modal {formatRupiah(a.costPrice)} • Jual{' '}
                        {formatRupiah(a.sellPrice)} • Margin{' '}
                        {formatRupiah(margin)}{' '}
                        {a.costPrice > 0
                          ? `(${formatPercent((margin / a.costPrice) * 100)})`
                          : ''}
                      </div>
                    </div>
                    <PaymentStatusBadge status={status} />
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title={`Riwayat Pembayaran Vendor (${payments.length})`} />
          {payments.length === 0 ? (
            <EmptyState
              title="Belum ada pembayaran"
              description="Catat pembayaran vendor dari halaman detail event."
            />
          ) : (
            <div className="space-y-2.5">
              {payments.map((p) => {
                const ev = db.events.find((e) => e.id === p.eventId);
                return (
                  <div
                    key={p.id}
                    className="p-3 rounded-xl border border-border flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="text-sm font-semibold">
                        {formatRupiah(p.amount)}
                      </div>
                      <div className="text-xs text-muted-foreground">
                        {formatDateID(p.paymentDate)} • {p.paymentType} •{' '}
                        {p.method} • {ev?.name ?? p.eventId}
                      </div>
                    </div>
                    <Badge
                      size="sm"
                      variant={p.status === 'active' ? 'success' : 'danger'}
                    >
                      {p.status === 'active' ? 'Aktif' : 'Batal'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>
    </AppShell>
  );
}
