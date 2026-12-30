'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { EmptyState } from '@/components/ui/EmptyState';
import { FinanceSubNav } from '@/features/finance/FinanceSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { PAYMENT_METHODS, PAYMENT_TYPES } from '@/config/constants';
import { formatDateID, formatRupiah } from '@/utils/format';
import type { PaymentMethod, PaymentType } from '@/types';

export default function ClientPaymentsPage() {
  const { db, hasPermission, addClientPayment, cancelClientPayment } =
    useKitamo();
  const [search, setSearch] = useState('');
  const [methodFilter, setMethodFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);

  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt && e.status !== 'Dibatalkan'),
    [db.events]
  );

  const [eventId, setEventId] = useState(activeEvents[0]?.id ?? '');
  const [paymentDate, setPaymentDate] = useState('2026-12-30');
  const [amount, setAmount] = useState('');
  const [paymentType, setPaymentType] = useState<PaymentType>('DP');
  const [method, setMethod] = useState<PaymentMethod>('Transfer Bank');
  const [reference, setReference] = useState('');
  const [notes, setNotes] = useState('');

  const eventMap = useMemo(
    () => new Map(db.events.map((e) => [e.id, e])),
    [db.events]
  );
  const clientMap = useMemo(
    () => new Map(db.clients.map((c) => [c.id, c])),
    [db.clients]
  );

  const payments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.clientPayments
      .filter((p) => {
        if (p.deletedAt) return false;
        if (methodFilter && p.method !== methodFilter) return false;
        if (q) {
          const evName = eventMap.get(p.eventId)?.name ?? '';
          const clName = clientMap.get(p.clientId)?.name ?? '';
          const ok =
            evName.toLowerCase().includes(q) ||
            clName.toLowerCase().includes(q) ||
            p.reference.toLowerCase().includes(q);
          if (!ok) return false;
        }
        return true;
      })
      .sort((a, b) => b.paymentDate.localeCompare(a.paymentDate));
  }, [db.clientPayments, search, methodFilter, eventMap, clientMap]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const ev = eventMap.get(eventId);
    if (!ev) {
      toast.error('Pilih event yang valid.');
      return;
    }
    const amt = Number(amount);
    if (!amt || amt <= 0) {
      toast.error('Nominal pembayaran harus lebih besar dari nol.');
      return;
    }
    addClientPayment({
      eventId: ev.id,
      clientId: ev.clientId,
      paymentDate,
      amount: amt,
      method,
      paymentType,
      reference: reference.trim() || `TRF-${Date.now().toString().slice(-6)}`,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
    setAmount('');
    setReference('');
    setNotes('');
  };

  return (
    <AppShell
      title="Pembayaran Klien"
      subtitle="Daftar transaksi masuk (DP, Cicilan, Pelunasan) untuk seluruh event."
      requiredPermission="finance.view"
      breadcrumbs={[
        { label: 'Keuangan', href: '/finance' },
        { label: 'Pembayaran Klien' },
      ]}
      actions={
        hasPermission('finance.create') && (
          <Button
            variant="sage"
            onClick={() => setModalOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Catat Pembayaran Klien
          </Button>
        )
      }
    >
      <FinanceSubNav />

      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Cari nama event, klien, atau referensi transaksi..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={methodFilter}
            onChange={(e) => setMethodFilter(e.target.value)}
            placeholder="Semua Metode Pembayaran"
            options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
          />
        </div>
      </Card>

      {payments.length === 0 ? (
        <EmptyState
          title="Belum ada transaksi pembayaran"
          description="Catat DP atau cicilan klien untuk mulai melacak pemasukan."
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Event & Klien</th>
                  <th className="px-4 py-3">Jenis</th>
                  <th className="px-4 py-3">Metode & Ref</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr
                    key={p.id}
                    className={p.status === 'cancelled' ? 'opacity-55' : ''}
                  >
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {formatDateID(p.paymentDate)}
                    </td>
                    <td className="px-4 py-3">
                      <Link
                        href={`/events/${p.eventId}`}
                        className="font-semibold text-foreground hover:text-primary"
                      >
                        {eventMap.get(p.eventId)?.name ?? p.eventId}
                      </Link>
                      <div className="text-xs text-muted-foreground">
                        {clientMap.get(p.clientId)?.name ?? '-'}
                      </div>
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="sage" size="sm">
                        {p.paymentType}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div className="font-medium">{p.method}</div>
                      <div className="text-muted-foreground">{p.reference}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(p.amount)}
                    </td>
                    <td className="px-4 py-3">
                      <Badge
                        size="sm"
                        variant={p.status === 'active' ? 'success' : 'danger'}
                      >
                        {p.status === 'active' ? 'Aktif' : 'Dibatalkan'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right">
                      {p.status === 'active' &&
                        hasPermission('finance.edit') && (
                          <button
                            type="button"
                            onClick={() => cancelClientPayment(p.id)}
                            className="text-xs text-status-critical hover:underline"
                          >
                            Batalkan
                          </button>
                        )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title="Catat Pembayaran Klien"
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <Select
            label="Pilih Event"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            options={activeEvents.map((e) => ({ value: e.id, label: e.name }))}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tanggal"
              type="date"
              value={paymentDate}
              onChange={(e) => setPaymentDate(e.target.value)}
              required
            />
            <Input
              label="Nominal (Rp)"
              type="number"
              min={1}
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Select
              label="Jenis"
              value={paymentType}
              onChange={(e) => setPaymentType(e.target.value as PaymentType)}
              options={PAYMENT_TYPES.map((t) => ({ value: t, label: t }))}
            />
            <Select
              label="Metode"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
          <Input
            label="Referensi"
            value={reference}
            onChange={(e) => setReference(e.target.value)}
            placeholder="TRF-..."
          />
          <Textarea
            label="Catatan"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              Simpan Pembayaran
            </Button>
          </div>
        </form>
      </Modal>
    </AppShell>
  );
}
