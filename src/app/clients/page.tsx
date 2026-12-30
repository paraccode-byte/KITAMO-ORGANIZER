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
  Mail,
  Instagram,
  MapPin,
} from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Textarea } from '@/components/ui/Textarea';
import { Modal } from '@/components/ui/Modal';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import type { Client } from '@/types';
import { formatDateID, formatRupiah } from '@/utils/format';

export default function ClientsPage() {
  const { db, hasPermission, createClient, updateClient, softDeleteClient } =
    useKitamo();

  const [search, setSearch] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editingClient, setEditingClient] = useState<Client | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Client | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [address, setAddress] = useState('');
  const [instagram, setInstagram] = useState('');
  const [notes, setNotes] = useState('');

  const activeClients = useMemo(
    () => db.clients.filter((c) => !c.deletedAt),
    [db.clients]
  );

  const clientMetrics = useMemo(() => {
    const map = new Map<
      string,
      { eventCount: number; contractTotal: number; paidTotal: number; remaining: number }
    >();
    for (const c of activeClients) {
      const events = db.events.filter(
        (e) => !e.deletedAt && e.clientId === c.id && e.status !== 'Dibatalkan'
      );
      const eventIds = new Set(events.map((e) => e.id));
      const contractTotal = events.reduce((s, e) => s + e.contractPrice, 0);
      const paidTotal = db.clientPayments
        .filter(
          (p) =>
            !p.deletedAt &&
            p.status === 'active' &&
            p.clientId === c.id &&
            eventIds.has(p.eventId)
        )
        .reduce((s, p) => s + p.amount, 0);
      map.set(c.id, {
        eventCount: events.length,
        contractTotal,
        paidTotal,
        remaining: Math.max(0, contractTotal - paidTotal),
      });
    }
    return map;
  }, [activeClients, db.events, db.clientPayments]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeClients.filter(
      (c) =>
        !q ||
        c.name.toLowerCase().includes(q) ||
        c.phone.toLowerCase().includes(q) ||
        c.address.toLowerCase().includes(q) ||
        (c.instagram ?? '').toLowerCase().includes(q)
    );
  }, [activeClients, search]);

  const openCreate = () => {
    setEditingClient(null);
    setName('');
    setPhone('');
    setEmail('');
    setAddress('');
    setInstagram('');
    setNotes('');
    setModalOpen(true);
  };

  const openEdit = (c: Client) => {
    setEditingClient(c);
    setName(c.name);
    setPhone(c.phone);
    setEmail(c.email ?? '');
    setAddress(c.address);
    setInstagram(c.instagram ?? '');
    setNotes(c.notes ?? '');
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      toast.error('Nama, telepon, dan alamat klien wajib diisi.');
      return;
    }
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.trim() || undefined,
      address: address.trim(),
      instagram: instagram.trim() || undefined,
      notes: notes.trim() || undefined,
    };
    if (editingClient) {
      updateClient(editingClient.id, payload);
    } else {
      createClient(payload);
    }
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Database Klien"
      subtitle="Master data klien terpisah dengan riwayat event, nilai kontrak, dan piutang."
      requiredPermission="clients.view"
      breadcrumbs={[{ label: 'Database Klien' }]}
      actions={
        hasPermission('clients.create') && (
          <Button
            variant="sage"
            onClick={openCreate}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Tambah Klien
          </Button>
        )
      }
    >
      <Card className="mb-5">
        <Input
          placeholder="Cari nama klien, nomor telepon, alamat, atau Instagram..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          leftIcon={<Search className="h-4 w-4" />}
        />
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada data klien"
          description="Tambahkan klien baru atau ubah kata kunci pencarian."
          actionLabel={hasPermission('clients.create') ? 'Tambah Klien' : undefined}
          onAction={hasPermission('clients.create') ? openCreate : undefined}
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3 font-semibold">Nama Klien</th>
                  <th className="px-4 py-3 font-semibold">Kontak</th>
                  <th className="px-4 py-3 font-semibold text-center">Event</th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Nilai Kontrak
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Terbayar
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">
                    Sisa Piutang
                  </th>
                  <th className="px-4 py-3 font-semibold text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => {
                  const m = clientMetrics.get(c.id) ?? {
                    eventCount: 0,
                    contractTotal: 0,
                    paidTotal: 0,
                    remaining: 0,
                  };
                  return (
                    <tr
                      key={c.id}
                      className="hover:bg-cream/30 dark:hover:bg-muted/20"
                    >
                      <td className="px-4 py-3 min-w-[200px]">
                        <Link
                          href={`/clients/${c.id}`}
                          className="font-semibold text-foreground hover:text-primary"
                        >
                          {c.name}
                        </Link>
                        <div className="text-xs text-muted-foreground mt-0.5 flex items-center gap-1">
                          <MapPin className="h-3 w-3 shrink-0" />
                          <span className="truncate max-w-[240px]">
                            {c.address}
                          </span>
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs space-y-0.5">
                        <div className="flex items-center gap-1.5 text-foreground">
                          <Phone className="h-3 w-3 text-muted-foreground" />
                          {c.phone}
                        </div>
                        {c.email && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Mail className="h-3 w-3" />
                            {c.email}
                          </div>
                        )}
                        {c.instagram && (
                          <div className="flex items-center gap-1.5 text-muted-foreground">
                            <Instagram className="h-3 w-3" />
                            {c.instagram}
                          </div>
                        )}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {m.eventCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatRupiah(m.contractTotal)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums text-status-good whitespace-nowrap">
                        {formatRupiah(m.paidTotal)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-status-critical whitespace-nowrap">
                        {formatRupiah(m.remaining)}
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/clients/${c.id}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted"
                            title="Detail Klien"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {hasPermission('clients.edit') && (
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="Edit Klien"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {hasPermission('clients.delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10"
                              title="Hapus Klien"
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
          <div className="px-4 py-3 border-t border-border text-xs text-muted-foreground">
            Total {filtered.length} klien • Terakhir diperbarui{' '}
            {formatDateID(new Date())}
          </div>
        </Card>
      )}

      {/* Modal Form */}
      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingClient ? 'Edit Data Klien' : 'Tambah Klien Baru'}
        maxWidth="md"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <Input
            label="Nama Klien"
            value={name}
            onChange={(e) => setName(e.target.value)}
            required
          />
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nomor Telepon"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
            />
          </div>
          <Input
            label="Instagram"
            value={instagram}
            onChange={(e) => setInstagram(e.target.value)}
            placeholder="@username"
          />
          <Textarea
            label="Alamat"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            required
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
              {editingClient ? 'Simpan Perubahan' : 'Simpan Klien'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) {
            softDeleteClient(deleteTarget.id);
          }
          setDeleteTarget(null);
        }}
        title="Hapus Klien ke Trash?"
        message={
          <>
            Apakah Anda yakin ingin memindahkan{' '}
            <strong>{deleteTarget?.name}</strong> ke Trash? Sistem akan menolak
            jika klien masih memiliki event aktif.
          </>
        }
        confirmLabel="Hapus Klien"
      />
    </AppShell>
  );
}
