'use client';

import React, { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import {
  Search,
  CalendarDays,
  Users,
  Store,
  UserCheck,
  Wallet,
  X,
  ArrowRight,
} from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { useKitamo } from '@/features/auth/KitamoContext';
import { formatDateID, formatRupiah } from '@/utils/format';

interface GlobalSearchModalProps {
  isOpen: boolean;
  onClose: () => void;
  query: string;
  onQueryChange: (q: string) => void;
}

export function GlobalSearchModal({
  isOpen,
  onClose,
  query,
  onQueryChange,
}: GlobalSearchModalProps) {
  const router = useRouter();
  const { db } = useKitamo();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return null;

    const events = db.events
      .filter(
        (e) =>
          !e.deletedAt &&
          (e.name.toLowerCase().includes(q) ||
            e.venue.toLowerCase().includes(q) ||
            e.category.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const clients = db.clients
      .filter(
        (c) =>
          !c.deletedAt &&
          (c.name.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q) ||
            (c.instagram ?? '').toLowerCase().includes(q))
      )
      .slice(0, 5);

    const vendors = db.vendors
      .filter(
        (v) =>
          !v.deletedAt &&
          (v.name.toLowerCase().includes(q) ||
            v.category.toLowerCase().includes(q) ||
            v.phone.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const crew = db.crew
      .filter(
        (c) =>
          !c.deletedAt &&
          (c.name.toLowerCase().includes(q) ||
            c.role.toLowerCase().includes(q) ||
            c.phone.toLowerCase().includes(q))
      )
      .slice(0, 5);

    const transactions = db.clientPayments
      .filter(
        (p) =>
          !p.deletedAt &&
          (p.reference.toLowerCase().includes(q) ||
            p.paymentType.toLowerCase().includes(q) ||
            (p.notes ?? '').toLowerCase().includes(q))
      )
      .slice(0, 5);

    const totalCount =
      events.length +
      clients.length +
      vendors.length +
      crew.length +
      transactions.length;

    return { events, clients, vendors, crew, transactions, totalCount };
  }, [db, query]);

  const navigate = (href: string) => {
    onClose();
    router.push(href);
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={onClose}
      maxWidth="2xl"
    >
      <div className="space-y-4">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <input
            type="text"
            autoFocus
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Cari event, klien, vendor, crew, atau referensi transaksi..."
            className="w-full h-11 pl-10 pr-10 rounded-xl border border-border bg-cream/40 dark:bg-muted/30 text-sm text-foreground focus:outline-none focus:ring-2 focus:ring-primary/40"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1 rounded-md text-muted-foreground hover:text-foreground"
              aria-label="Hapus pencarian"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {!results ? (
          <div className="py-10 text-center text-xs text-muted-foreground">
            Ketik kata kunci (contoh: <span className="font-semibold text-foreground">Claro</span>,{' '}
            <span className="font-semibold text-foreground">Wedding</span>,{' '}
            <span className="font-semibold text-foreground">Lontara</span>, atau{' '}
            <span className="font-semibold text-foreground">Yusuf</span>) untuk mencari di seluruh modul.
          </div>
        ) : results.totalCount === 0 ? (
          <div className="py-10 text-center">
            <p className="text-sm font-medium text-foreground">
              Tidak ditemukan hasil untuk &ldquo;{query}&rdquo;
            </p>
            <p className="text-xs text-muted-foreground mt-1">
              Coba kata kunci lain atau periksa halaman modul terkait.
            </p>
          </div>
        ) : (
          <div className="space-y-4 max-h-[60vh] overflow-y-auto pr-1">
            {results.events.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                  <span className="flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5" /> Event
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/events')}
                    className="text-primary hover:underline normal-case font-medium"
                  >
                    Lihat semua event
                  </button>
                </div>
                <div className="space-y-1">
                  {results.events.map((ev) => (
                    <button
                      key={ev.id}
                      type="button"
                      onClick={() => navigate(`/events/${ev.id}`)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {ev.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {formatDateID(ev.eventDate)} • {ev.venue}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.clients.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                  <span className="flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5" /> Klien
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/clients')}
                    className="text-primary hover:underline normal-case font-medium"
                  >
                    Lihat semua klien
                  </button>
                </div>
                <div className="space-y-1">
                  {results.clients.map((cl) => (
                    <button
                      key={cl.id}
                      type="button"
                      onClick={() => navigate(`/clients/${cl.id}`)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {cl.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {cl.phone} • {cl.address}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.vendors.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                  <span className="flex items-center gap-1.5">
                    <Store className="h-3.5 w-3.5" /> Vendor
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/vendors')}
                    className="text-primary hover:underline normal-case font-medium"
                  >
                    Lihat semua vendor
                  </button>
                </div>
                <div className="space-y-1">
                  {results.vendors.map((v) => (
                    <button
                      key={v.id}
                      type="button"
                      onClick={() => navigate(`/vendors/${v.id}`)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {v.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {v.category} • {v.phone}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.crew.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                  <span className="flex items-center gap-1.5">
                    <UserCheck className="h-3.5 w-3.5" /> Crew
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/crew')}
                    className="text-primary hover:underline normal-case font-medium"
                  >
                    Lihat semua crew
                  </button>
                </div>
                <div className="space-y-1">
                  {results.crew.map((cr) => (
                    <button
                      key={cr.id}
                      type="button"
                      onClick={() => navigate(`/crew/${cr.id}`)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {cr.name}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {cr.role} • {cr.phone}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}

            {results.transactions.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-1.5 px-1">
                  <span className="flex items-center gap-1.5">
                    <Wallet className="h-3.5 w-3.5" /> Transaksi Pembayaran
                  </span>
                  <button
                    type="button"
                    onClick={() => navigate('/finance/payments')}
                    className="text-primary hover:underline normal-case font-medium"
                  >
                    Lihat keuangan
                  </button>
                </div>
                <div className="space-y-1">
                  {results.transactions.map((tr) => (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => navigate(`/events/${tr.eventId}`)}
                      className="w-full flex items-center justify-between gap-3 px-3 py-2.5 rounded-xl hover:bg-muted/70 text-left transition-colors"
                    >
                      <div className="min-w-0">
                        <div className="text-sm font-medium text-foreground truncate">
                          {tr.reference} ({tr.paymentType}) —{' '}
                          {formatRupiah(tr.amount)}
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {formatDateID(tr.paymentDate)} • {tr.method}
                        </div>
                      </div>
                      <ArrowRight className="h-4 w-4 text-muted-foreground shrink-0" />
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </Modal>
  );
}
