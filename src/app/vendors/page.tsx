'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Plus,
  Search,
  Eye,
  Edit3,
  Trash2,
  Phone,
  Landmark,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { VENDOR_CATEGORIES } from '@/config/constants';
import type { Vendor, VendorCategory } from '@/types';
import { formatRupiah } from '@/utils/format';

export default function VendorsPage() {
  const { db, hasPermission, createVendor, updateVendor, softDeleteVendor } =
    useKitamo();

  const [search, setSearch] = useState('');
  const [catFilter, setCatFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Vendor | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Vendor | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [category, setCategory] = useState<VendorCategory>('Dekorasi');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);

  const activeVendors = useMemo(
    () => db.vendors.filter((v) => !v.deletedAt),
    [db.vendors]
  );

  const vendorStats = useMemo(() => {
    const map = new Map<
      string,
      { eventCount: number; totalCost: number; totalPaid: number; unpaid: number }
    >();
    for (const v of activeVendors) {
      const assignments = db.eventVendors.filter(
        (ev) => !ev.deletedAt && ev.vendorId === v.id && ev.usageType !== 'Exclude'
      );
      const totalCost = assignments.reduce((s, a) => s + a.costPrice, 0);
      const totalPaid = db.vendorPayments
        .filter(
          (vp) => !vp.deletedAt && vp.status === 'active' && vp.vendorId === v.id
        )
        .reduce((s, vp) => s + vp.amount, 0);
      map.set(v.id, {
        eventCount: assignments.length,
        totalCost,
        totalPaid,
        unpaid: Math.max(0, totalCost - totalPaid),
      });
    }
    return map;
  }, [activeVendors, db.eventVendors, db.vendorPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeVendors.filter((v) => {
      if (catFilter && v.category !== catFilter) return false;
      if (statusFilter === 'active' && !v.isActive) return false;
      if (statusFilter === 'inactive' && v.isActive) return false;
      if (q) {
        const ok =
          v.name.toLowerCase().includes(q) ||
          v.category.toLowerCase().includes(q) ||
          v.phone.toLowerCase().includes(q);
        if (!ok) return false;
      }
      return true;
    });
  }, [activeVendors, search, catFilter, statusFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setCategory('Dekorasi');
    setBankName('');
    setBankAccount('');
    setBankAccountHolder('');
    setNotes('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (v: Vendor) => {
    setEditing(v);
    setName(v.name);
    setPhone(v.phone);
    setCategory(v.category);
    setBankName(v.bankName);
    setBankAccount(v.bankAccount);
    setBankAccountHolder(v.bankAccountHolder);
    setNotes(v.notes ?? '');
    setIsActive(v.isActive);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !bankName.trim()) {
      toast.error('Nama vendor, telepon, dan nama bank wajib diisi.');
      return;
    }
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      category,
      bankName: bankName.trim(),
      bankAccount: bankAccount.trim(),
      bankAccountHolder: bankAccountHolder.trim() || name.trim(),
      notes: notes.trim() || undefined,
      isActive,
    };
    if (editing) {
      updateVendor(editing.id, payload);
    } else {
      createVendor(payload);
    }
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Database Vendor"
      subtitle="Master vendor partner, rekening pembayaran, dan pelacakan tagihan belum lunas."
      requiredPermission="vendors.view"
      breadcrumbs={[{ label: 'Vendor' }]}
      actions={
        hasPermission('vendors.create') && (
          <Button
            variant="sage"
            onClick={openCreate}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Tambah Vendor
          </Button>
        )
      }
    >
      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Cari nama vendor, kategori, atau telepon..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={catFilter}
            onChange={(e) => setCatFilter(e.target.value)}
            placeholder="Semua Kategori Vendor"
            options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: c }))}
          />
          <Select
            value={statusFilter}
            onChange={(e) =>
              setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')
            }
            options={[
              { value: 'all', label: 'Semua Status' },
              { value: 'active', label: 'Aktif' },
              { value: 'inactive', label: 'Nonaktif' },
            ]}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada data vendor"
          description="Tambahkan vendor baru ke master database."
          actionLabel={hasPermission('vendors.create') ? 'Tambah Vendor' : undefined}
          onAction={hasPermission('vendors.create') ? openCreate : undefined}
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Vendor</th>
                  <th className="px-4 py-3">Kategori</th>
                  <th className="px-4 py-3">Rekening Bank</th>
                  <th className="px-4 py-3 text-center">Event</th>
                  <th className="px-4 py-3 text-right">Total Modal</th>
                  <th className="px-4 py-3 text-right">Belum Lunas</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((v) => {
                  const st = vendorStats.get(v.id) ?? {
                    eventCount: 0,
                    totalCost: 0,
                    totalPaid: 0,
                    unpaid: 0,
                  };
                  return (
                    <tr key={v.id} className="hover:bg-cream/30 dark:hover:bg-muted/20">
                      <td className="px-4 py-3 min-w-[200px]">
                        <Link
                          href={`/vendors/${v.id}`}
                          className="font-semibold text-foreground hover:text-primary"
                        >
                          {v.name}
                        </Link>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3" /> {v.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3">
                        <Badge variant="sage" size="sm">
                          {v.category}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-xs">
                        <div className="flex items-center gap-1 font-medium text-foreground">
                          <Landmark className="h-3 w-3 text-muted-foreground" />
                          {v.bankName} — {v.bankAccount}
                        </div>
                        <div className="text-muted-foreground">
                          a.n. {v.bankAccountHolder}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {st.eventCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatRupiah(st.totalCost)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-status-critical whitespace-nowrap">
                        {formatRupiah(st.unpaid)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          size="sm"
                          variant={v.isActive ? 'success' : 'neutral'}
                        >
                          {v.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/vendors/${v.id}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted"
                            title="Detail Vendor"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {hasPermission('vendors.edit') && (
                            <button
                              type="button"
                              onClick={() => openEdit(v)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="Edit Vendor"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {hasPermission('vendors.delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(v)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10"
                              title="Hapus Vendor"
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
        </Card>
      )}

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Data Vendor' : 'Tambah Vendor Baru'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Vendor"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Select
              label="Kategori"
              value={category}
              onChange={(e) => setCategory(e.target.value as VendorCategory)}
              options={VENDOR_CATEGORIES.map((c) => ({ value: c, label: c }))}
            />
            <Input
              label="Nomor Telepon"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <Input
              label="Nama Bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
              required
            />
            <Input
              label="Nomor Rekening"
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
            />
            <Input
              label="Nama Pemilik Rekening"
              value={bankAccountHolder}
              onChange={(e) => setBankAccountHolder(e.target.value)}
            />
          </div>
          <Textarea
            label="Catatan Vendor"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <input
              id="vendor-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <label htmlFor="vendor-active" className="text-sm text-foreground">
              Vendor aktif dan tersedia untuk penugasan event
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              {editing ? 'Simpan Perubahan' : 'Simpan Vendor'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) softDeleteVendor(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Hapus Vendor ke Trash?"
        message={
          <>
            Pindahkan <strong>{deleteTarget?.name}</strong> ke Trash? Vendor yang
            masih terpasang di event aktif tidak dapat dihapus.
          </>
        }
        confirmLabel="Hapus Vendor"
      />
    </AppShell>
  );
}
