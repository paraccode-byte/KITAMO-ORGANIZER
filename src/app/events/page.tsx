'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Pin,
  Eye,
  Edit3,
  Trash2,
  LayoutGrid,
  List,
  CalendarDays,
  MapPin,
} from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import {
  EventPriorityBadge,
  EventStatusBadge,
  PaymentStatusBadge,
} from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { Pagination } from '@/components/shared/Pagination';
import { useKitamo } from '@/features/auth/KitamoContext';
import {
  EVENT_CATEGORIES,
  EVENT_PRIORITIES,
  EVENT_STATUSES,
} from '@/config/constants';
import { calculateEventFinance } from '@/services/financeService';
import { formatDateID, formatRupiah } from '@/utils/format';

export default function EventsPage() {
  const { db, hasPermission, togglePinEvent, softDeleteEvent } = useKitamo();

  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [priorityFilter, setPriorityFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [sortBy, setSortBy] = useState<'date_asc' | 'date_desc' | 'contract_desc'>('date_asc');
  const [viewMode, setViewMode] = useState<'table' | 'card'>('table');
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [deleteId, setDeleteId] = useState<string | null>(null);

  const clientMap = useMemo(
    () => new Map(db.clients.map((c) => [c.id, c])),
    [db.clients]
  );

  const filteredEvents = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = db.events.filter((ev) => {
      if (ev.deletedAt) return false;
      if (categoryFilter && ev.category !== categoryFilter) return false;
      if (statusFilter && ev.status !== statusFilter) return false;
      if (priorityFilter && ev.priority !== priorityFilter) return false;
      if (monthFilter && !ev.eventDate.startsWith(monthFilter)) return false;
      if (q) {
        const clientName = clientMap.get(ev.clientId)?.name ?? '';
        const match =
          ev.name.toLowerCase().includes(q) ||
          ev.venue.toLowerCase().includes(q) ||
          clientName.toLowerCase().includes(q);
        if (!match) return false;
      }
      return true;
    });

    list.sort((a, b) => {
      if (sortBy === 'date_asc') return a.eventDate.localeCompare(b.eventDate);
      if (sortBy === 'date_desc') return b.eventDate.localeCompare(a.eventDate);
      return b.contractPrice - a.contractPrice;
    });

    return list;
  }, [
    db.events,
    search,
    categoryFilter,
    statusFilter,
    priorityFilter,
    monthFilter,
    sortBy,
    clientMap,
  ]);

  const totalPages = Math.max(1, Math.ceil(filteredEvents.length / pageSize));
  const safePage = Math.min(page, totalPages);
  const pagedEvents = filteredEvents.slice(
    (safePage - 1) * pageSize,
    safePage * pageSize
  );

  return (
    <AppShell
      title="Manajemen Event"
      subtitle="Kelola jadwal, prosesi, klien, vendor, dan crew setiap acara."
      requiredPermission="events.view"
      breadcrumbs={[{ label: 'Manajemen Event' }]}
      actions={
        <>
          <Link href="/calendar">
            <Button variant="outline" leftIcon={<CalendarDays className="h-4 w-4" />}>
              Lihat Kalender
            </Button>
          </Link>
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
      {/* Filters */}
      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2">
            <Input
              placeholder="Cari nama event, klien, atau venue..."
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={categoryFilter}
            onChange={(e) => {
              setCategoryFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Semua Kategori"
            options={EVENT_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Select
            value={statusFilter}
            onChange={(e) => {
              setStatusFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Semua Status"
            options={EVENT_STATUSES.map((s) => ({ value: s, label: s }))}
          />
          <Select
            value={priorityFilter}
            onChange={(e) => {
              setPriorityFilter(e.target.value);
              setPage(1);
            }}
            placeholder="Semua Prioritas"
            options={EVENT_PRIORITIES.map((p) => ({ value: p, label: p }))}
          />
          <Input
            type="month"
            value={monthFilter}
            onChange={(e) => {
              setMonthFilter(e.target.value);
              setPage(1);
            }}
            aria-label="Filter bulan event"
          />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 mt-4 pt-3 border-t border-border">
          <div className="flex items-center gap-2 text-xs text-muted-foreground">
            <span>Urutkan:</span>
            <select
              value={sortBy}
              onChange={(e) =>
                setSortBy(
                  e.target.value as 'date_asc' | 'date_desc' | 'contract_desc'
                )
              }
              className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
            >
              <option value="date_asc">Tanggal Terdekat</option>
              <option value="date_desc">Tanggal Terbaru</option>
              <option value="contract_desc">Nilai Kontrak Tertinggi</option>
            </select>
            {(search ||
              categoryFilter ||
              statusFilter ||
              priorityFilter ||
              monthFilter) && (
              <button
                type="button"
                onClick={() => {
                  setSearch('');
                  setCategoryFilter('');
                  setStatusFilter('');
                  setPriorityFilter('');
                  setMonthFilter('');
                  setPage(1);
                }}
                className="text-primary hover:underline ml-2"
              >
                Reset filter
              </button>
            )}
          </div>

          <div className="inline-flex items-center rounded-xl border border-border p-0.5 bg-cream/40 dark:bg-muted/30">
            <button
              type="button"
              onClick={() => setViewMode('table')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                viewMode === 'table'
                  ? 'bg-surface text-foreground shadow-xs'
                  : 'text-muted-foreground'
              }`}
            >
              <List className="h-3.5 w-3.5" /> Tabel
            </button>
            <button
              type="button"
              onClick={() => setViewMode('card')}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium ${
                viewMode === 'card'
                  ? 'bg-surface text-foreground shadow-xs'
                  : 'text-muted-foreground'
              }`}
            >
              <LayoutGrid className="h-3.5 w-3.5" /> Kartu
            </button>
          </div>
        </div>
      </Card>

      {pagedEvents.length === 0 ? (
        <EmptyState
          title="Belum ada event yang cocok"
          description="Tambahkan event baru atau ubah kata kunci dan filter pencarian Anda."
          actionLabel={hasPermission('events.create') ? 'Tambah Event Baru' : undefined}
          onAction={
            hasPermission('events.create')
              ? () => {
                  window.location.href = '/events/new';
                }
              : undefined
          }
        />
      ) : viewMode === 'table' ? (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">Pin</th>
                  <th className="px-4 py-3 font-semibold">Event & Venue</th>
                  <th className="px-4 py-3 font-semibold">Klien</th>
                  <th className="px-4 py-3 font-semibold">Tanggal</th>
                  <th className="px-4 py-3 font-semibold">Status</th>
                  <th className="px-4 py-3 font-semibold">Prioritas</th>
                  <th className="px-4 py-3 font-semibold text-right">Kontrak</th>
                  <th className="px-4 py-3 font-semibold">Pembayaran</th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {pagedEvents.map((ev) => {
                  const client = clientMap.get(ev.clientId);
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
                    <tr
                      key={ev.id}
                      className="hover:bg-cream/30 dark:hover:bg-muted/20 transition-colors"
                    >
                      <td className="px-4 py-3">
                        <button
                          type="button"
                          onClick={() => togglePinEvent(ev.id)}
                          title={ev.isPinned ? 'Lepas Pin' : 'Pin Event'}
                          className={`p-1.5 rounded-lg transition-colors ${
                            ev.isPinned
                              ? 'text-primary bg-primary/10'
                              : 'text-muted-foreground hover:bg-muted'
                          }`}
                        >
                          <Pin
                            className={`h-4 w-4 ${
                              ev.isPinned ? 'fill-primary/30' : ''
                            }`}
                          />
                        </button>
                      </td>
                      <td className="px-4 py-3 min-w-[220px]">
                        <Link
                          href={`/events/${ev.id}`}
                          className="font-semibold text-foreground hover:text-primary transition-colors block"
                        >
                          {ev.name}
                        </Link>
                        <div className="text-xs text-muted-foreground mt-0.5">
                          {ev.category} • {ev.venue}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs text-foreground">
                        {client?.name ?? '-'}
                      </td>
                      <td className="px-4 py-3 text-xs whitespace-nowrap tabular-nums">
                        <div className="font-medium text-foreground">
                          {formatDateID(ev.eventDate)}
                        </div>
                        <div className="text-muted-foreground">
                          {ev.startTime}–{ev.endTime}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <EventStatusBadge status={ev.status} />
                      </td>
                      <td className="px-4 py-3">
                        <EventPriorityBadge priority={ev.priority} />
                      </td>
                      <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                        {formatRupiah(ev.contractPrice)}
                      </td>
                      <td className="px-4 py-3">
                        <PaymentStatusBadge status={fin.paymentStatus} />
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/events/${ev.id}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted"
                            title="Detail Event"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {hasPermission('events.edit') && (
                            <Link
                              href={`/events/${ev.id}/edit`}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="Edit Event"
                            >
                              <Edit3 className="h-4 w-4" />
                            </Link>
                          )}
                          {hasPermission('events.delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteId(ev.id)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10"
                              title="Hapus ke Trash"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-4 pb-4">
            <Pagination
              currentPage={safePage}
              totalPages={totalPages}
              totalItems={filteredEvents.length}
              pageSize={pageSize}
              onPageChange={setPage}
            />
          </div>
        </Card>
      ) : (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {pagedEvents.map((ev) => {
              const client = clientMap.get(ev.clientId);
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
                <Card key={ev.id} className="flex flex-col justify-between gap-3">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex flex-wrap gap-1.5">
                        <EventStatusBadge status={ev.status} />
                        <EventPriorityBadge priority={ev.priority} />
                      </div>
                      <button
                        type="button"
                        onClick={() => togglePinEvent(ev.id)}
                        className={`p-1.5 rounded-lg ${
                          ev.isPinned
                            ? 'text-primary bg-primary/10'
                            : 'text-muted-foreground hover:bg-muted'
                        }`}
                      >
                        <Pin className="h-4 w-4" />
                      </button>
                    </div>
                    <Link
                      href={`/events/${ev.id}`}
                      className="text-base font-semibold text-foreground hover:text-primary mt-2 block"
                    >
                      {ev.name}
                    </Link>
                    <div className="text-xs text-muted-foreground mt-1">
                      Klien: {client?.name ?? '-'}
                    </div>
                    <div className="text-xs text-muted-foreground mt-2 space-y-1">
                      <div className="flex items-center gap-1.5">
                        <CalendarDays className="h-3.5 w-3.5" />
                        {formatDateID(ev.eventDate)} ({ev.startTime}–{ev.endTime})
                      </div>
                      <div className="flex items-center gap-1.5">
                        <MapPin className="h-3.5 w-3.5 shrink-0" />
                        <span className="truncate">{ev.venue}</span>
                      </div>
                    </div>
                  </div>
                  <div className="pt-3 border-t border-border flex items-center justify-between gap-2">
                    <div>
                      <div className="text-xs text-muted-foreground">Kontrak</div>
                      <div className="text-sm font-bold text-foreground">
                        {formatRupiah(ev.contractPrice)}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <PaymentStatusBadge status={fin.paymentStatus} />
                      <Link href={`/events/${ev.id}`}>
                        <Button size="sm" variant="outline">
                          Detail
                        </Button>
                      </Link>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>
          <Pagination
            currentPage={safePage}
            totalPages={totalPages}
            totalItems={filteredEvents.length}
            pageSize={pageSize}
            onPageChange={setPage}
          />
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) softDeleteEvent(deleteId);
          setDeleteId(null);
        }}
        title="Pindahkan Event ke Trash?"
        message="Event yang dihapus akan dipindahkan ke Trash dan tidak lagi dihitung dalam total operasional aktif. Anda masih dapat memulihkannya nanti."
        confirmLabel="Hapus ke Trash"
      />
    </AppShell>
  );
}
