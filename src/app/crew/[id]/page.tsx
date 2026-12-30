'use client';

import React, { useMemo } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { Phone, MapPin, Landmark } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { formatDateID, formatRupiah } from '@/utils/format';

export default function CrewDetailPage() {
  const params = useParams<{ id: string }>();
  const router = useRouter();
  const { db } = useKitamo();

  const member = db.crew.find((c) => c.id === params.id && !c.deletedAt);

  const assignments = useMemo(
    () =>
      db.crewAssignments
        .filter((ca) => !ca.deletedAt && ca.crewId === params.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [db.crewAssignments, params.id]
  );

  const payments = useMemo(
    () =>
      db.crewPayments
        .filter((cp) => !cp.deletedAt && cp.crewId === params.id)
        .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate)),
    [db.crewPayments, params.id]
  );

  if (!member) {
    return (
      <AppShell
        title="Crew Tidak Ditemukan"
        breadcrumbs={[
          { label: 'Crew & Jadwal', href: '/crew' },
          { label: 'Tidak Ditemukan' },
        ]}
      >
        <EmptyState
          title="Crew tidak ditemukan"
          description="Data crew tidak tersedia atau sudah dihapus."
          actionLabel="Kembali ke Master Crew"
          onAction={() => router.push('/crew')}
        />
      </AppShell>
    );
  }

  const totalHonor = assignments.reduce((s, a) => s + a.honor, 0);
  const totalPaid = payments
    .filter((p) => p.status === 'active')
    .reduce((s, p) => s + p.amount, 0);

  return (
    <AppShell
      title={member.name}
      subtitle={`${member.role} • ${member.isActive ? 'Aktif' : 'Nonaktif'}`}
      requiredPermission="crew.view"
      breadcrumbs={[
        { label: 'Crew & Jadwal', href: '/crew' },
        { label: member.name },
      ]}
    >
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5 mb-6">
        <Card className="space-y-2.5 text-sm">
          <CardHeader title="Profil Crew" />
          <div className="flex items-center gap-2">
            <Phone className="h-4 w-4 text-primary" />
            <span>{member.phone}</span>
          </div>
          <div className="flex items-start gap-2 text-muted-foreground">
            <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
            <span>{member.address}</span>
          </div>
          <div className="flex items-center gap-2 text-muted-foreground">
            <Landmark className="h-4 w-4 text-primary" />
            <span>
              {member.bankName} — {member.bankAccount}
            </span>
          </div>
          {member.notes && (
            <p className="text-xs text-muted-foreground pt-2 border-t border-border">
              {member.notes}
            </p>
          )}
        </Card>

        <Card className="lg:col-span-2 grid grid-cols-1 sm:grid-cols-3 gap-4 items-center">
          <div className="p-4 rounded-xl bg-cream/50 dark:bg-muted/30">
            <div className="text-xs text-muted-foreground">Total Penugasan</div>
            <div className="text-xl font-bold mt-1">
              {assignments.length} Event
            </div>
          </div>
          <div className="p-4 rounded-xl bg-status-good/10">
            <div className="text-xs text-muted-foreground">Honor Terbayar</div>
            <div className="text-xl font-bold text-status-good mt-1">
              {formatRupiah(totalPaid)}
            </div>
          </div>
          <div className="p-4 rounded-xl bg-status-warning/15">
            <div className="text-xs text-muted-foreground">Sisa Honor</div>
            <div className="text-xl font-bold text-amber-800 dark:text-amber-300 mt-1">
              {formatRupiah(Math.max(0, totalHonor - totalPaid))}
            </div>
          </div>
        </Card>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <Card>
          <CardHeader title="Jadwal & Riwayat Penugasan" />
          {assignments.length === 0 ? (
            <EmptyState
              title="Belum ada penugasan"
              description="Tugaskan crew ini dari halaman detail event."
            />
          ) : (
            <div className="space-y-2.5">
              {assignments.map((ca) => {
                const ev = db.events.find((e) => e.id === ca.eventId);
                const att = db.attendance.find(
                  (a) => !a.deletedAt && a.crewAssignmentId === ca.id
                );
                return (
                  <div
                    key={ca.id}
                    className="p-3 rounded-xl border border-border flex items-start justify-between gap-3"
                  >
                    <div>
                      <Link
                        href={`/events/${ca.eventId}`}
                        className="font-semibold text-sm text-foreground hover:text-primary"
                      >
                        {ev?.name ?? ca.eventId}
                      </Link>
                      <div className="text-xs text-muted-foreground mt-0.5">
                        {formatDateID(ca.date)} • {ca.startTime}–{ca.endTime} •{' '}
                        {ca.roleOnEvent}
                      </div>
                      <div className="text-xs font-medium text-foreground mt-1">
                        Honor: {formatRupiah(ca.honor)}
                      </div>
                    </div>
                    <Badge
                      size="sm"
                      variant={
                        att?.status === 'Hadir'
                          ? 'success'
                          : att?.status
                          ? 'warning'
                          : 'neutral'
                      }
                    >
                      {att?.status ?? 'Belum Absen'}
                    </Badge>
                  </div>
                );
              })}
            </div>
          )}
        </Card>

        <Card>
          <CardHeader title="Riwayat Pembayaran Honor" />
          {payments.length === 0 ? (
            <EmptyState
              title="Belum ada pembayaran honor"
              description="Pembayaran honor dicatat dari tab Crew pada detail event."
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
                        {formatDateID(p.paymentDate)} • {p.method} •{' '}
                        {ev?.name ?? p.eventId}
                      </div>
                    </div>
                    <Badge
                      size="sm"
                      variant={p.status === 'active' ? 'success' : 'danger'}
                    >
                      {p.status === 'active' ? 'Dibayar' : 'Batal'}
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
