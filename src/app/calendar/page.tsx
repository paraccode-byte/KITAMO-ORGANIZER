'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  ChevronLeft,
  ChevronRight,
  Calendar as CalendarIcon,
  List,
  Columns3,
  Clock,
  MapPin,
  Plus,
} from 'lucide-react';
import {
  addDays,
  addMonths,
  endOfMonth,
  endOfWeek,
  format,
  isSameDay,
  isSameMonth,
  startOfMonth,
  startOfWeek,
  subMonths,
} from 'date-fns';
import { id as idLocale } from 'date-fns/locale';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { EventStatusBadge } from '@/components/ui/Badge';
import { useKitamo } from '@/features/auth/KitamoContext';
import { formatDateID } from '@/utils/format';

export default function CalendarPage() {
  const { db, hasPermission } = useKitamo();
  const [viewMode, setViewMode] = useState<'monthly' | 'weekly' | 'list'>('monthly');
  const [currentDate, setCurrentDate] = useState(new Date('2026-12-30T08:00:00+08:00'));

  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt),
    [db.events]
  );

  const clientMap = useMemo(
    () => new Map(db.clients.map((c) => [c.id, c])),
    [db.clients]
  );

  const eventsByDate = useMemo(() => {
    const map = new Map<string, typeof activeEvents>();
    for (const ev of activeEvents) {
      const arr = map.get(ev.eventDate) ?? [];
      arr.push(ev);
      map.set(ev.eventDate, arr);
    }
    return map;
  }, [activeEvents]);

  const monthDays = useMemo(() => {
    const start = startOfWeek(startOfMonth(currentDate), { weekStartsOn: 1 });
    const end = endOfWeek(endOfMonth(currentDate), { weekStartsOn: 1 });
    const days: Date[] = [];
    let d = start;
    while (d <= end) {
      days.push(d);
      d = addDays(d, 1);
    }
    return days;
  }, [currentDate]);

  const weekDays = useMemo(() => {
    const start = startOfWeek(currentDate, { weekStartsOn: 1 });
    return Array.from({ length: 7 }, (_, i) => addDays(start, i));
  }, [currentDate]);

  const listEvents = useMemo(() => {
    return [...activeEvents].sort((a, b) =>
      a.eventDate.localeCompare(b.eventDate)
    );
  }, [activeEvents]);

  const handlePrev = () => {
    if (viewMode === 'weekly') {
      setCurrentDate((d) => addDays(d, -7));
    } else {
      setCurrentDate((d) => subMonths(d, 1));
    }
  };

  const handleNext = () => {
    if (viewMode === 'weekly') {
      setCurrentDate((d) => addDays(d, 7));
    } else {
      setCurrentDate((d) => addMonths(d, 1));
    }
  };

  return (
    <AppShell
      title="Kalender Event"
      subtitle="Jadwal lengkap seluruh acara KITAMO ORGANIZER (Monthly, Weekly, dan List)."
      requiredPermission="events.view"
      breadcrumbs={[{ label: 'Kalender Event' }]}
      actions={
        hasPermission('events.create') && (
          <Link href="/events/new">
            <Button variant="sage" leftIcon={<Plus className="h-4 w-4" />}>
              Tambah Event
            </Button>
          </Link>
        )
      }
    >
      <Card className="mb-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <Button
              size="sm"
              variant="outline"
              onClick={handlePrev}
              aria-label="Sebelumnya"
            >
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <div className="min-w-[160px] text-center font-semibold text-sm text-foreground capitalize">
              {format(currentDate, 'MMMM yyyy', { locale: idLocale })}
            </div>
            <Button
              size="sm"
              variant="outline"
              onClick={handleNext}
              aria-label="Berikutnya"
            >
              <ChevronRight className="h-4 w-4" />
            </Button>
            <Button
              size="sm"
              variant="ghost"
              onClick={() =>
                setCurrentDate(new Date('2026-12-30T08:00:00+08:00'))
              }
            >
              Hari Ini
            </Button>
          </div>

          <div className="inline-flex items-center rounded-xl border border-border p-1 bg-cream/40 dark:bg-muted/30 self-start sm:self-auto">
            <button
              type="button"
              onClick={() => setViewMode('monthly')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                viewMode === 'monthly'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <CalendarIcon className="h-3.5 w-3.5" /> Monthly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('weekly')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                viewMode === 'weekly'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <Columns3 className="h-3.5 w-3.5" /> Weekly
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ${
                viewMode === 'list'
                  ? 'bg-primary text-primary-foreground'
                  : 'text-muted-foreground hover:text-foreground'
              }`}
            >
              <List className="h-3.5 w-3.5" /> List
            </button>
          </div>
        </div>
      </Card>

      {viewMode === 'monthly' && (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <div className="min-w-[700px]">
              <div className="grid grid-cols-7 border-b border-border bg-cream/50 dark:bg-muted/30 text-xs font-semibold text-muted-foreground text-center">
                {['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].map((d) => (
                  <div key={d} className="py-2.5 border-r border-border last:border-r-0">
                    {d}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7">
                {monthDays.map((day) => {
                  const iso = format(day, 'yyyy-MM-dd');
                  const dayEvents = eventsByDate.get(iso) ?? [];
                  const inMonth = isSameMonth(day, currentDate);
                  const isToday = isSameDay(
                    day,
                    new Date('2026-12-30T08:00:00+08:00')
                  );
                  return (
                    <div
                      key={iso}
                      className={`min-h-[110px] p-2 border-b border-r border-border last:border-r-0 ${
                        inMonth ? 'bg-surface' : 'bg-muted/25 opacity-60'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-1.5">
                        <span
                          className={`text-xs font-semibold w-6 h-6 rounded-full flex items-center justify-center ${
                            isToday
                              ? 'bg-primary text-primary-foreground'
                              : 'text-foreground'
                          }`}
                        >
                          {format(day, 'd')}
                        </span>
                      </div>
                      <div className="space-y-1">
                        {dayEvents.map((ev) => (
                          <Link
                            key={ev.id}
                            href={`/events/${ev.id}`}
                            className={`block px-2 py-1 rounded-lg text-[11px] font-medium truncate transition-colors ${
                              ev.status === 'Dibatalkan'
                                ? 'bg-status-critical/10 text-status-critical line-through'
                                : ev.status === 'Selesai'
                                ? 'bg-status-good/15 text-emerald-800 dark:text-emerald-300'
                                : 'bg-primary/15 text-primary hover:bg-primary/25'
                            }`}
                            title={`${ev.name} (${ev.startTime}–${ev.endTime})`}
                          >
                            {ev.startTime} {ev.name}
                          </Link>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </Card>
      )}

      {viewMode === 'weekly' && (
        <div className="grid grid-cols-1 md:grid-cols-7 gap-3">
          {weekDays.map((day) => {
            const iso = format(day, 'yyyy-MM-dd');
            const dayEvents = eventsByDate.get(iso) ?? [];
            return (
              <Card key={iso} className="p-3 min-h-[220px] flex flex-col">
                <div className="pb-2 mb-2 border-b border-border">
                  <div className="text-[11px] text-muted-foreground capitalize">
                    {format(day, 'EEEE', { locale: idLocale })}
                  </div>
                  <div className="text-sm font-bold text-foreground">
                    {format(day, 'dd MMM yyyy', { locale: idLocale })}
                  </div>
                </div>
                {dayEvents.length === 0 ? (
                  <p className="text-xs text-muted-foreground italic mt-2">
                    Tidak ada jadwal
                  </p>
                ) : (
                  <div className="space-y-2">
                    {dayEvents.map((ev) => (
                      <Link
                        key={ev.id}
                        href={`/events/${ev.id}`}
                        className="block p-2.5 rounded-xl border border-border bg-cream/40 dark:bg-muted/20 hover:border-primary/50"
                      >
                        <div className="text-xs font-semibold text-foreground line-clamp-2">
                          {ev.name}
                        </div>
                        <div className="text-[11px] text-muted-foreground mt-1">
                          {ev.startTime}–{ev.endTime}
                        </div>
                        <div className="mt-1.5">
                          <EventStatusBadge status={ev.status} />
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </Card>
            );
          })}
        </div>
      )}

      {viewMode === 'list' && (
        <Card noPadding className="overflow-hidden">
          <div className="divide-y divide-border">
            {listEvents.map((ev) => (
              <Link
                key={ev.id}
                href={`/events/${ev.id}`}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 hover:bg-cream/40 dark:hover:bg-muted/20 transition-colors"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="font-semibold text-sm text-foreground">
                      {ev.name}
                    </span>
                    <EventStatusBadge status={ev.status} />
                  </div>
                  <div className="text-xs text-muted-foreground mt-1">
                    Klien: {clientMap.get(ev.clientId)?.name ?? '-'} •{' '}
                    {ev.category}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-muted-foreground mt-1.5">
                    <span className="inline-flex items-center gap-1">
                      <CalendarIcon className="h-3.5 w-3.5" />
                      {formatDateID(ev.eventDate)}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <Clock className="h-3.5 w-3.5" />
                      {ev.startTime}–{ev.endTime} WITA
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="h-3.5 w-3.5" />
                      {ev.venue}
                    </span>
                  </div>
                </div>
                <Button size="sm" variant="outline" className="shrink-0 self-start sm:self-center">
                  Buka Detail
                </Button>
              </Link>
            ))}
          </div>
        </Card>
      )}
    </AppShell>
  );
}
