'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Trash2 } from 'lucide-react';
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
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { FinanceSubNav } from '@/features/finance/FinanceSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { EXPENSE_CATEGORIES, PAYMENT_METHODS } from '@/config/constants';
import { formatDateID, formatRupiah } from '@/utils/format';
import type { ExpenseCategory, PaymentMethod } from '@/types';

export default function ExpensesPage() {
  const { db, hasPermission, addExpense, softDeleteExpense } = useKitamo();
  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [deleteId, setDeleteId] = useState<string | null>(null);

  const [title, setTitle] = useState('');
  const [date, setDate] = useState('2026-12-30');
  const [category, setCategory] = useState<ExpenseCategory>('Operasional');
  const [amount, setAmount] = useState('');
  const [eventId, setEventId] = useState('');
  const [recipient, setRecipient] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('Transfer Bank');
  const [notes, setNotes] = useState('');

  const activeEvents = useMemo(
    () => db.events.filter((e) => !e.deletedAt),
    [db.events]
  );
  const eventMap = useMemo(
    () => new Map(activeEvents.map((e) => [e.id, e])),
    [activeEvents]
  );

  const expenses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return db.expenses
      .filter((ex) => {
        if (ex.deletedAt) return false;
        if (catFilter && ex.category !== catFilter) return false;
        if (q) {
          const evName = ex.eventId ? eventMap.get(ex.eventId)?.name ?? '' : '';
          const ok =
            ex.title.toLowerCase().includes(q) ||
            ex.recipient.toLowerCase().includes(q) ||
            evName.toLowerCase().includes(q);
          if (!ok) return false;
        }
        return true;
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  }, [db.expenses, search, catFilter, eventMap]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!title.trim() || !recipient.trim()) {
      toast.error('Nama pengeluaran dan penerima wajib diisi.');
      return;
    }
    if (Number.isNaN(amt) || amt <= 0) {
      toast.error('Nominal pengeluaran harus lebih besar dari nol.');
      return;
    }
    addExpense({
      date,
      title: title.trim(),
      category,
      amount: amt,
      eventId: eventId || undefined,
      recipient: recipient.trim(),
      method,
      notes: notes.trim() || undefined,
    });
    setModalOpen(false);
    setTitle('');
    setAmount('');
    setRecipient('');
    setEventId('');
    setNotes('');
  };

  return (
    <AppShell
      title="Pengeluaran Operasional"
      subtitle="Catat pengeluaran terkait event maupun biaya operasional kantor umum."
      requiredPermission="finance.view"
      breadcrumbs={[
        { label: 'Keuangan', href: '/finance' },
        { label: 'Pengeluaran' },
      ]}
      actions={
        hasPermission('finance.create') && (
          <Button
            variant="sage"
            onClick={() => setModalOpen(true)}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Catat Pengeluaran
          </Button>
        )
      }
    >
      <FinanceSubNav />

      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Cari nama pengeluaran, penerima, atau event..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            placeholder="Semua Kategori"
            options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
        </div>
      </Card>

      {expenses.length === 0 ? (
        <EmptyState
          title="Belum ada catatan pengeluaran"
          description="Tambahkan pengeluaran operasional atau biaya event."
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Tanggal</th>
                  <th className="px-4 py-3">Pengeluaran</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Event Terkait</th>
                  <th className="px-4 py-3">Penerima & Metode</th>
                  <th className="px-4 py-3 text-right">Nominal</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {expenses.map((ex) => (
                  <tr key={ex.id}>
                    <td className="px-4 py-3 text-xs whitespace-nowrap">
                      {formatDateID(ex.date)}
                    </td>
                    <td className="px-4 py-3">
                      <div className="font-semibold text-foreground">
                        {ex.title}
                      </div>
                      {ex.notes && (
                        <div className="text-xs text-muted-foreground">
                          {ex.notes}
                        </div>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <Badge variant="neutral" size="sm">
                        {ex.category}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-xs">
                      {ex.eventId ? (
                        <Link
                          href={`/events/${ex.eventId}`}
                          className="text-primary hover:underline font-medium"
                        >
                          {eventMap.get(ex.eventId)?.name ?? ex.eventId}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">
                          Pengeluaran Umum
                        </span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-xs">
                      <div>{ex.recipient}</div>
                      <div className="text-muted-foreground">{ex.method}</div>
                    </td>
                    <td className="px-4 py-3 text-right font-semibold tabular-nums whitespace-nowrap">
                      {formatRupiah(ex.amount)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      {hasPermission('finance.edit') && (
                        <button
                          type="button"
                          onClick={() => setDeleteId(ex.id)}
                          className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10"
                          title="Hapus ke Trash"
                        >
                          <Trash2 className="h-4 w-4" />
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
        title="Catat Pengeluaran Baru"
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Nama Pengeluaran"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            required
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Tanggal"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
            <Select
              label="Kategori"
              value={category}
              onChange={(e) => setCategory(e.target.value as ExpenseCategory)}
              options={EXPENSE_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
          </div>
          <Input
            label="Nominal (Rp)"
            type="number"
            min={1}
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            required
          />
          <Select
            label="Event Terkait (Opsional)"
            value={eventId}
            onChange={(e) => setEventId(e.target.value)}
            placeholder="Pengeluaran Umum (Tanpa Event)"
            options={activeEvents.map((e) => ({ value: e.id, label: e.name }))}
          />
          <div className="grid grid-cols-2 gap-3">
            <Input
              label="Penerima"
              value={recipient}
              onChange={(e) => setRecipient(e.target.value)}
              required
            />
            <Select
              label="Metode"
              value={method}
              onChange={(e) => setMethod(e.target.value as PaymentMethod)}
              options={PAYMENT_METHODS.map((m) => ({ value: m, label: m }))}
            />
          </div>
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
              Simpan Pengeluaran
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteId)}
        onClose={() => setDeleteId(null)}
        onConfirm={() => {
          if (deleteId) softDeleteExpense(deleteId);
          setDeleteId(null);
        }}
        title="Hapus Pengeluaran ke Trash?"
        message="Pengeluaran akan dipindahkan ke Trash dan tidak lagi dihitung dalam total biaya."
        confirmLabel="Hapus"
      />
    </AppShell>
  );
}
