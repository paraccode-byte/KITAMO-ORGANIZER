'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone, Mail, Instagram, MapPin, Plus } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import {
  EventStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { calculateEventFinance } from '@/services/financeService';
import { formatDateID, formatRupiah } from '@/utils/format';

export default function ClientDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { db } = useKitamo();

  const client = db.clients.find((c) => c.id === params.id && !c.deletedAt);

  const clientEvents = useMemo(
    () =>
      db.events
        .filter((e) => !e.deletedAt && e.clientId === params.id)
        .sort((a, b) => b.eventDate.localeCompare(a.eventDate)),
    [db.events, params.id]
  );

  const totals = useMemo(() => {
    let contract = 0;
    let paid = 0;
    let remaining = 0;
    for (const ev of clientEvents) {
      if (ev.status === 'Dibatalkan') continue;
      const fin = calculateEventFinance(
        ev,
        db.clientPayments,
        db.expenses,
        db.eventVendors,
        db.vendorPayments,
        db.crewAssignments,
        db.crewPayments
      );
      contract += fin.contractPrice;
      paid += fin.totalClientPaid;
      remaining += fin.remainingReceivable;
    }
    return { contract, paid, remaining };
  }, [clientEvents, db]);

  if (!client) {
    return (
      <AppShell
        title="Klien Tidak Ditemukan"
        breadcrumbs={[
          { label: 'Database Klien', href: '/clients' },
          { label: 'Tidak Ditemukan' },
        ]}
      >
        <EmptyState
          title="Klien tidak ditemukan"
          description="Data klien tidak tersedia atau telah dihapus."
          actionLabel="Kembali ke Daftar Klien"
          onAction={() => router.push('/clients')}
        />
      </AppShell>
    );
  }

  return (
    <AppShell
      title={client.name}
      subtitle={`ID Klien: ${client.id} • Terdaftar ${formatDateID(client.createdAt)}`}
      requiredPermission="clients.view"
      breadcrumbs={[
        { label: 'Database Klien', href: '/clients' },
        { label: client.name },
      ]}
      actions={
        <Link href="/events/new">
          <Button variant="sage" leftIcon={<Plus className="h-4 w-4" />}>
            Buat Event untuk Klien
          </Button>
        </Link>
      }
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <Card className="space-y-2.5 text-sm">
          <CardHeader title="Profil Kontak" />
          <div className="flex items-center gap-2 text-foreground">
            <Phone className="h-4 w-4 text-primary" />
            <span>{client.phone}</span>
          </div>
          {client.email && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Mail className="h-4 w-4 text-primary" />
              <span>{client.email}</span>
            </div>
          )}
          {client.instagram && (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Instagram className="h-4 w-4 text-primary" />
              <span>{client.instagram}</span>
            </div>
          )}
          <div className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>{client.address}</span>
          </div>
          {client.notes && (
            <div className="pt-2 border-t border-border text-xs text-muted-foreground">
              {client.notes}
            </div>
          )}
        </Card>

        <Card className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="p-4 rounded-xl bg-cream/50 dark:bg-muted/30">
            <div className="text-xs text-muted-foreground">Total Nilai Kontrak</div>
            <div className="text-xl font-bold text-foreground mt-1">
              {formatRupiah(totals.contract)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-status-good/10">
            <div className="text-xs text-muted-foreground">Total Pembayaran</div>
            <div className="text-xl font-bold text-status-good mt-1">
              {formatRupiah(totals.paid)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-status-critical/10">
            <div className="text-xs text-muted-foreground">Sisa Pembayaran</div>
            <div className="text-xl font-bold text-status-critical mt-1">
              {formatRupiah(totals.remaining)}
            </div>
          </div>
        </Card>
      </div>

      <Card>
        <CardHeader
          title={`Riwayat Event Klien (${clientEvents.length})`}
          subtitle="Seluruh event yang terkait dengan klien ini"
        />
        {clientEvents.length === 0 ? (
          <EmptyState
            title="Belum ada event untuk klien ini"
            description="Buat event baru untuk memulai pencatatan operasional."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-3 py-2.5">Nama Event</th>
                  <th className="px-3 py-2.5">Tanggal</th>
                  <th className="px-3 py-2.5">Status</th>
                  <th className="px-3 py-2.5 text-right">Kontrak</th>
                  <th className="px-3 py-2.5 text-right">Dibayar</th>
                  <th className="px-3 py-2.5">Status Bayar</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {clientEvents.map((ev) => {
                  const fin = calculateEventFinance(
                    ev,
                    db.clientPayments,
                    db.expenses,
                    db.eventVendors,
                    db.vendorPayments,
                    db.crewAssignments,
                    db.crewPayments
                  );
                  return (
                    <tr key={ev.id}>
                      <td className="px-3 py-3">
                        <Link
                          href={`/events/${ev.id}`}
                          className="font-semibold text-foreground hover:text-primary"
                        >
                          {ev.name}
                        </Link>
                        <div className="text-xs text-muted-foreground">
                          {ev.category} • {ev.venue}
                        </div>
                      </td>
                      <td className="px-3 py-3 text-xs">
                        {formatDateID(ev.eventDate)}
                      </td>
                      <td className="px-3 py-3">
                        <EventStatusBadge status={ev.status} />
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums">
                        {formatRupiah(fin.contractPrice)}
                      </td>
                      <td className="px-3 py-3 text-right tabular-nums text-status-good">
                        {formatRupiah(fin.totalClientPaid)}
                      </td>
                      <td className="px-3 py-3">
                        <PaymentStatusBadge status={fin.paymentStatus} />
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </AppShell>
  );
}
