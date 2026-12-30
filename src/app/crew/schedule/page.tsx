'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ChevronLeft,
  ChevronRight,
  Clock,
} from 'lucide-react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { CrewSubNav } from '@/features/crew/CrewSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { detectAllCrewConflicts } from '@/services/crewConflictService';
import { formatDateID } from '@/utils/format';

export default function CrewSchedulePage() {
  const { db } = useKitamo();
  const [crewFilter, setCrewFilter] = useState('');
  const [eventFilter, setEventFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [currentMonth, setCurrentMonth] = useState(
    new Date('2027-01-01T08:00:00+08:00')
  );

  const activeCrew = useMemo(
    () => db.crew.filter((c) => !c.deletedAt),
    [db.crew]
  );
  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt && e.status !== 'Dibatalkan'),
    [db.events]
  );

  const crewMap = useMemo(
    () => new Map(activeCrew.map((c) => [c.id, c])),
    [activeCrew]
  );
  const eventMap = useMemo(
    () => new Map(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );

  const conflicts = useMemo(
    () => detectAllCrewConflicts(db.crewAssignments, db.events, db.crew),
    [db.crewAssignments, db.events, db.crew]
  );

  const filteredAssignments = useMemo(() => {
    return db.crewAssignments
      .filter((ca) => {
        if (ca.deletedAt) return false;
        if (!eventMap.has(ca.eventId) || !crewMap.has(ca.crewId)) return false;
        if (crewFilter && ca.crewId !== crewFilter) return false;
        if (eventFilter && ca.eventId !== eventFilter) return false;
        if (dateFilter && ca.date !== dateFilter) return false;
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [db.crewAssignments, crewFilter, eventFilter, dateFilter, eventMap, crewMap]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentMonth), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentMonth), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [currentMonth]);

  const assignmentsByDate = useMemo(() => {
    const map = new Map<string, typeof filteredAssignments>();
    for (const a of filteredAssignments) {
      const arr = map.get(a.date) ?? [];
      arr.push(a);
      map.set(a.date, arr);
    }
    return map;
  }, [filteredAssignments]);

  return (
    <AppShell
      title="Jadwal Crew & Deteksi Bentrok"
      subtitle="Pantau ketersediaan crew secara bulanan, per individu, dan konflik waktu tumpang tindih."
      requiredPermission="crew.view"
      breadcrumbs={[
        { label: 'Crew & Jadwal', href: '/crew' },
        { label: 'Jadwal Crew' },
      ]}
    >
      <CrewSubNav />

      {/* Conflict Warning Panel */}
      {conflicts.length > 0 && (
        <Card className="mb-5 border-amber-300 dark:border-amber-700/60 bg-amber-50/80 dark:bg-amber-950/30">
          <div className="flex items-center gap-2 text-sm font-semibold text-amber-900 dark:text-amber-200 mb-3">
            <AlertTriangle className="h-4 w-4 text-amber-600" />
            Deteksi Jadwal Bentrok Otomatis ({conflicts.length} konflik)
          </div>
          <div className="space-y-2">
            {conflicts.map((c, idx) => (
              <div
                key={idx}
                className="p-3 rounded-xl bg-surface border border-amber-200 dark:border-amber-800/50 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <span className="font-bold text-foreground">{c.crewName}</span>{' '}
                  • Tanggal <strong>{formatDateID(c.date)}</strong>
                  <div className="text-muted-foreground mt-1">
                    1){' '}
                    <Link
                      href={`/events/${c.eventAId}`}
                      className="text-primary underline font-medium"
                    >
                      {c.eventAName}
                    </Link>{' '}
                    ({c.timeA}) &nbsp;vs&nbsp; 2){' '}
                    <Link
                      href={`/events/${c.eventBId}`}
                      className="text-primary underline font-medium"
                    >
                      {c.eventBName}
                    </Link>{' '}
                    ({c.timeB})
                  </div>
                </div>
                <div className="flex gap-2 shrink-0">
                  <Link href={`/events/${c.eventAId}`}>
                    <Button size="sm" variant="outline">
                      Event A
                    </Button>
                  </Link>
                  <Link href={`/events/${c.eventBId}`}>
                    <Button size="sm" variant="outline">
                      Event B
                    </Button>
                  </Link>
                </div>
              </div>
            ))}
          </div>
        </Card>
      )}

      {/* Filters */}
      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3 items-end">
          <Select
            label="Filter Nama Crew"
            value={crewFilter}
            onChange={(e) => setCrewFilter(e.target.value)}
            placeholder="Seluruh Crew"
            options={activeCrew.map((c) => ({
              value: c.id,
              label: `${c.name} (${c.role})`,
            }))}
          />
          <Select
            label="Filter Event"
            value={eventFilter}
            onChange={(e) => setEventFilter(e.target.value)}
            placeholder="Seluruh Event"
            options={activeEvents.map((e) => ({ value: e.id, label: e.name }))}
          />
          <Input
            label="Filter Tanggal"
            type="date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
          />
          <Button
            variant="outline"
            onClick={() => {
              setCrewFilter('');
              setEventFilter('');
              setDateFilter('');
            }}
          >
            Reset Filter
          </Button>
        </div>
      </Card>

      {/* Monthly Schedule Calendar */}
      <Card noPadding className="overflow-hidden mb-6">
        <div className="p-4 border-b border-border flex items-center justify-between">
          <h3 className="text-sm font-semibold text-foreground">
            Kalender Penugasan Crew
          </h3>
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentMonth((m) => subMonths(m, 1))}
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="text-xs font-semibold min-w-[120px] text-center capitalize">
              {format(currentMonth, 'MMMM yyyy', { locale: idLocale })}
            </span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => setCurrentMonth((m) => addMonths(m, 1))}
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
        <div className="overflow-x-auto">
          <div className="min-w-[700px]">
            <div className="grid grid-cols-7 border-b border-border bg-cream/50 dark:bg-muted/30 text-xs font-semibold text-muted-foreground text-center">
              {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                <div key={d} className="py-2 border-r border-border last:border-r-0">
                  {d}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {monthDays.map((day) => {
                const iso = format(day, 'yyyy-MM-dd');
                const items = assignmentsByDate.get(iso) ?? [];
                const inMonth = isSameMonth(day, currentMonth);
                return (
                  <div
                    key={iso}
                    className={`min-h-[95px] p-2 border-b border-r border-border last:border-r-0 ${
                      inMonth ? 'bg-surface' : 'bg-muted/25 opacity-60'
                    }`}
                  >
                    <div className="text-xs font-semibold mb-1">
                      {format(day, 'd')}
                    </div>
                    <div className="space-y-1">
                      {items.map((a) => {
                        const isConflict = conflicts.some(
                          (cf) =>
                            cf.assignmentId === a.id ||
                            cf.conflictingAssignmentId === a.id
                        );
                        return (
                          <Link
                            key={a.id}
                            href={`/events/${a.eventId}`}
                            className={`block px-1.5 py-1 rounded text-[10px] font-medium truncate ${
                              isConflict
                                ? 'bg-amber-500/20 text-amber-900 dark:text-amber-200 border border-amber-400/50'
                                : 'bg-primary/15 text-primary'
                            }`}
                            title={`${crewMap.get(a.crewId)?.name} — ${eventMap.get(a.eventId)?.name} (${a.startTime}-${a.endTime})`}
                          >
                            {crewMap.get(a.crewId)?.name.split(' ')[0]} •{' '}
                            {a.startTime}
                          </Link>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </Card>

      {/* Detailed Assignment List */}
      <Card>
        <CardHeader
          title={`Daftar Penugasan (${filteredAssignments.length})`}
          subtitle="Seluruh penugasan sesuai filter aktif"
        />
        <div className="space-y-2">
          {filteredAssignments.map((a) => {
            const member = crewMap.get(a.crewId);
            const ev = eventMap.get(a.eventId);
            const isConflict = conflicts.some(
              (cf) =>
                cf.assignmentId === a.id || cf.conflictingAssignmentId === a.id
            );
            return (
              <div
                key={a.id}
                className="p-3 rounded-xl border border-border flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <Link
                      href={`/crew/${a.crewId}`}
                      className="font-semibold text-sm text-foreground hover:text-primary"
                    >
                      {member?.name}
                    </Link>
                    <Badge size="sm" variant="neutral">
                      {a.roleOnEvent}
                    </Badge>
                    {isConflict && (
                      <Badge size="sm" variant="warning">
                        Bentrok Jadwal
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Event:{' '}
                    <Link
                      href={`/events/${a.eventId}`}
                      className="text-primary hover:underline font-medium"
                    >
                      {ev?.name}
                    </Link>
                  </div>
                </div>
                <div className="text-xs text-muted-foreground flex items-center gap-1.5 whitespace-nowrap">
                  <Clock className="h-3.5 w-3.5" />
                  {formatDateID(a.date)} • {a.startTime}–{a.endTime} WITA
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </AppShell>
  );
}
