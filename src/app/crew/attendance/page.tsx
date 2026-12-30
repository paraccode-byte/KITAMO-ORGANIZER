'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { CheckCircle2 } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Modal } from '@/components/ui/Modal';
import { Textarea } from '@/components/ui/Textarea';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { CrewSubNav } from '@/features/crew/CrewSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ATTENDANCE_STATUSES } from '@/config/constants';
import { formatDateID } from '@/utils/format';
import type { AttendanceStatus } from '@/types';

export default function CrewAttendancePage() {
  const { db, hasPermission, recordAttendance } = useKitamo();
  const [eventFilter, setEventFilter] = useState('');

  const [targetId, setTargetId] = useState<string | null>(null);
  const [status, setStatus] = useState<AttendanceStatus>('Hadir');
  const [checkIn, setCheckIn] = useState('08:00');
  const [checkOut, setCheckOut] = useState('16:00');
  const [notes, setNotes] = useState('');

  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt && e.status !== 'Dibatalkan'),
    [db.events]
  );
  const eventMap = useMemo(
    () => new Map(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );
  const crewMap = useMemo(
    () => new Map(db.crew.filter((c) => !c.deletedAt).map((c) => [c.id, c])),
    [db.crew]
  );

  const assignments = useMemo(() => {
    return db.crewAssignments
      .filter((ca) => {
        if (ca.deletedAt) return false;
        if (!eventMap.has(ca.eventId) || !crewMap.has(ca.crewId)) return false;
        if (eventFilter && ca.eventId !== eventFilter) return false;
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.crewAssignments, eventFilter, eventMap, crewMap]);

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const ca = assignments.find((x) => x.id === targetId);
    if (!ca) return;
    recordAttendance({
      crewAssignmentId: ca.id,
      crewId: ca.crewId,
      eventId: ca.eventId,
      date: ca.date,
      status,
      checkInTime: status === 'Hadir' ? checkIn : undefined,
      checkOutTime: status === 'Hadir' ? checkOut : undefined,
      notes: notes.trim() || undefined,
    });
    setTargetId(null);
  };

  return (
    <AppShell
      title="Absensi Crew"
      subtitle="Check-in, check-out, dan status kehadiran crew yang terhubung ke penugasan event."
      requiredPermission="crew.view"
      breadcrumbs={[
        { label: 'Crew & Jadwal', href: '/crew' },
        { label: 'Absensi Crew' },
      ]}
    >
      <CrewSubNav />

      <Card className="mb-5">
        <div className="max-w-md">
          <Select
            label="Filter Event"
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            placeholder="Semua Event"
            options={activeEvents.map((e) => ({ value: e.id, label: e.name }))}
          />
        </div>
      </Card>

      {assignments.length === 0 ? (
        <EmptyState
          title="Belum ada penugasan crew"
          description="Tugaskan crew terlebih dahulu pada halaman detail event."
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Nama Crew</th>
                  <th className="px-4 py-3">Event & Role</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3">Check-in / Out</th>
                  <th className="px-4 py-3">Catatan</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {assignments.map((ca) => {
                  const member = crewMap.get(ca.crewId);
                  const ev = eventMap.get(ca.eventId);
                  const att = db.attendance.find(
                    (a) => !a.deletedAt && a.crewAssignmentId === ca.id
                  );
                  return (
                    <tr key={ca.id}>
                      <td className="px-4 py-3 text-xs whitespace-nowrap">
                        {formatDateID(ca.date)}
                      </td>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        <Link
                          href={`/crew/${ca.crewId}`}
                          className="hover:text-primary"
                        >
                          {member?.name}
                        </Link>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <Link
                          href={`/events/${ca.eventId}`}
                          className="text-primary hover:underline font-medium block"
                        >
                          {ev?.name}
                        </Link>
                        <span className="text-muted-foreground">
                          {ca.roleOnEvent} ({ca.startTime}–{ca.endTime})
                        </span>
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          size="sm"
                          variant={
                            att?.status === 'Hadir'
                              ? 'success'
                              : att?.status === 'Tidak Hadir'
                              ? 'danger'
                              : att?.status
                              ? 'warning'
                              : 'neutral'
                          }
                        >
                          {att?.status ?? 'Belum Absen'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs tabular-nums">
                        {att?.checkInTime
                          ? `${att.checkInTime} – ${att.checkOutTime ?? 'Belum Checkout'}`
                          : '-'}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {att?.notes ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-right">
                        {hasPermission('crew.edit') && (
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => {
                              setTargetId(ca.id);
                              setStatus(att?.status ?? 'Hadir');
                              setCheckIn(att?.checkInTime ?? ca.startTime);
                              setCheckOut(att?.checkOutTime ?? ca.endTime);
                              setNotes(att?.notes ?? '');
                            }}
                          >
                            Update Absensi
                          </Button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={Boolean(targetId)}
        onClose={() => setTargetId(null)}
        title="Catat / Perbarui Absensi Crew"
        maxWidth="md"
      >
        <form onSubmit={handleSave} className="space-y-3">
          <Select
            label="Status Kehadiran"
            value={status}
            onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
            options={ATTENDANCE_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          {status === 'Hadir' && (
            <div className="grid grid-cols-2 gap-3">
              <Input
                label="Check-in"
                type="time"
                value={checkIn}
                onChange={(e) => setCheckIn(e.target.value)}
              />
              <Input
                label="Check-out"
                type="time"
                value={checkOut}
                onChange={(e) => setCheckOut(e.target.value)}
              />
            </div>
          )}
          <Textarea
            label="Catatan"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setTargetId(null)}>
              Batal
            </Button>
            <Button
              type="submit"
              variant="sage"
              leftIcon={<CheckCircle2 className="h-4 w-4" />}
            >
              Simpan Absensi
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
