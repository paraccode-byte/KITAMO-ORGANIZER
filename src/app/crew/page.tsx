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
  AlertTriangle,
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
import { CrewSubNav } from '@/features/crew/CrewSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { CREW_ROLES } from '@/config/constants';
import { detectAllCrewConflicts } from '@/services/crewConflictService';
import type { Crew, CrewRole } from '@/types';
import { formatRupiah } from '@/utils/format';

export default function CrewPage() {
  const { db, hasPermission, createCrew, updateCrew, softDeleteCrew } =
    useKitamo();

  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Crew | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Crew | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [role, setRole] = useState<CrewRole>('Wedding Organizer');
  const [address, setAddress] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccount, setBankAccount] = useState('');
  const [notes, setNotes] = useState('');
  const [isActive, setIsActive] = useState(true);

  const activeCrew = useMemo(
    () => db.crew.filter((c) => !c.deletedAt),
    [db.crew]
  );

  const conflicts = useMemo(
    () => detectAllCrewConflicts(db.crewAssignments, db.events, db.crew),
    [db.crewAssignments, db.events, db.crew]
  );

  const crewMetrics = useMemo(() => {
    const map = new Map<
      string,
      { assignmentCount: number; totalHonor: number; paidHonor: number; hasConflict: boolean }
    >();
    for (const c of activeCrew) {
      const assignments = db.crewAssignments.filter(
        (ca) => !ca.deletedAt && ca.crewId === c.id
      );
      const totalHonor = assignments.reduce((s, a) => s + a.honor, 0);
      const paidHonor = db.crewPayments
        .filter(
          (cp) => !cp.deletedAt && cp.status === 'active' && cp.crewId === c.id
        )
        .reduce((s, p) => s + p.amount, 0);
      const hasConflict = conflicts.some((cf) => cf.crewId === c.id);
      map.set(c.id, {
        assignmentCount: assignments.length,
        totalHonor,
        paidHonor,
        hasConflict,
      });
    }
    return map;
  }, [activeCrew, db.crewAssignments, db.crewPayments, conflicts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return activeCrew.filter((c) => {
      if (roleFilter && c.role !== roleFilter) return false;
      if (q) {
        const ok =
          c.name.toLowerCase().includes(q) ||
          c.role.toLowerCase().includes(q) ||
          c.phone.toLowerCase().includes(q);
        if (!ok) return false;
      }
      return true;
    });
  }, [activeCrew, search, roleFilter]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setPhone('');
    setRole('Wedding Organizer');
    setAddress('');
    setBankName('');
    setBankAccount('');
    setNotes('');
    setIsActive(true);
    setModalOpen(true);
  };

  const openEdit = (c: Crew) => {
    setEditing(c);
    setName(c.name);
    setPhone(c.phone);
    setRole(c.role);
    setAddress(c.address);
    setBankName(c.bankName);
    setBankAccount(c.bankAccount);
    setNotes(c.notes ?? '');
    setIsActive(c.isActive);
    setModalOpen(true);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim() || !address.trim()) {
      toast.error('Nama, telepon, dan alamat crew wajib diisi.');
      return;
    }
    const payload = {
      name: name.trim(),
      phone: phone.trim(),
      role,
      address: address.trim(),
      bankName: bankName.trim() || '-',
      bankAccount: bankAccount.trim() || '-',
      notes: notes.trim() || undefined,
      isActive,
    };
    if (editing) {
      updateCrew(editing.id, payload);
    } else {
      createCrew(payload);
    }
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Manajemen Crew"
      subtitle="Master data crew lapangan, role, penugasan, honor, dan deteksi bentrok jadwal."
      requiredPermission="crew.view"
      breadcrumbs={[{ label: 'Crew & Jadwal' }]}
      actions={
        hasPermission('crew.create') && (
          <Button
            variant="sage"
            onClick={openCreate}
            leftIcon={<Plus className="h-4 w-4" />}
          >
            Tambah Crew
          </Button>
        )
      }
    >
      <CrewSubNav />

      {conflicts.length > 0 && (
        <div className="mb-5 rounded-2xl border border-amber-300 dark:border-amber-700/60 bg-amber-50 dark:bg-amber-950/30 p-4 flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="h-4 w-4 text-amber-600 shrink-0" />
            <span>
              Terdapat <strong>{conflicts.length}</strong> bentrok jadwal crew pada
              penugasan event aktif.
            </span>
          </div>
          <Link href="/crew/schedule">
            <Button size="sm" variant="outline">
              Lihat Bentrok
            </Button>
          </Link>
        </div>
      )}

      <Card className="mb-5">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="sm:col-span-2">
            <Input
              placeholder="Cari nama crew, telepon, atau role..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              leftIcon={<Search className="h-4 w-4" />}
            />
          </div>
          <Select
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
            placeholder="Semua Role Crew"
            options={CREW_ROLES.map((r) => ({ value: r, label: r }))}
          />
        </div>
      </Card>

      {filtered.length === 0 ? (
        <EmptyState
          title="Belum ada data crew"
          description="Tambahkan crew baru ke master database."
          actionLabel={hasPermission('crew.create') ? 'Tambah Crew' : undefined}
          onAction={hasPermission('crew.create') ? openCreate : undefined}
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Nama Crew</th>
                  <th className="px-4 py-3">Role Utama</th>
                  <th className="px-4 py-3">Rekening</th>
                  <th className="px-4 py-3 text-center">Penugasan</th>
                  <th className="px-4 py-3 text-right">Total Honor</th>
                  <th className="px-4 py-3 text-right">Sisa Honor</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {filtered.map((c) => {
                  const m = crewMetrics.get(c.id) ?? {
                    assignmentCount: 0,
                    totalHonor: 0,
                    paidHonor: 0,
                    hasConflict: false,
                  };
                  return (
                    <tr key={c.id} className="hover:bg-cream/30 dark:hover:bg-muted/20">
                      <td className="px-4 py-3 min-w-[190px]">
                        <div className="flex items-center gap-1.5">
                          <Link
                            href={`/crew/${c.id}`}
                            className="font-semibold text-foreground hover:text-primary"
                          >
                            {c.name}
                          </Link>
                          {m.hasConflict && (
                            <Badge variant="warning" size="sm">
                              Bentrok
                            </Badge>
                          )}
                        </div>
                        <div className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                          <Phone className="h-3 w-3" /> {c.phone}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-xs">{c.role}</td>
                      <td className="px-4 py-3 text-xs">
                        {c.bankName} • {c.bankAccount}
                      </td>
                      <td className="px-4 py-3 text-center font-semibold">
                        {m.assignmentCount}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums whitespace-nowrap">
                        {formatRupiah(m.totalHonor)}
                      </td>
                      <td className="px-4 py-3 text-right tabular-nums font-semibold text-amber-700 dark:text-amber-300 whitespace-nowrap">
                        {formatRupiah(Math.max(0, m.totalHonor - m.paidHonor))}
                      </td>
                      <td className="px-4 py-3">
                        <Badge
                          size="sm"
                          variant={c.isActive ? 'success' : 'neutral'}
                        >
                          {c.isActive ? 'Aktif' : 'Nonaktif'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1">
                          <Link
                            href={`/crew/${c.id}`}
                            className="p-1.5 rounded-lg text-muted-foreground hover:text-primary hover:bg-muted"
                            title="Detail Crew"
                          >
                            <Eye className="h-4 w-4" />
                          </Link>
                          {hasPermission('crew.edit') && (
                            <button
                              type="button"
                              onClick={() => openEdit(c)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                              title="Edit Crew"
                            >
                              <Edit3 className="h-4 w-4" />
                            </button>
                          )}
                          {hasPermission('crew.delete') && (
                            <button
                              type="button"
                              onClick={() => setDeleteTarget(c)}
                              className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10"
                              title="Hapus Crew"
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
        title={editing ? 'Edit Data Crew' : 'Tambah Crew Baru'}
        maxWidth="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Lengkap"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Nomor Telepon"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
            <Select
              label="Role Utama"
              value={role}
              onChange={(e) => setRole(e.target.value as CrewRole)}
              options={CREW_ROLES.map((r) => ({ value: r, label: r }))}
            />
            <Input
              label="Nama Bank"
              value={bankName}
              onChange={(e) => setBankName(e.target.value)}
            />
            <Input
              label="Nomor Rekening"
              value={bankAccount}
              onChange={(e) => setBankAccount(e.target.value)}
            />
            <Input
              label="Alamat"
              value={address}
              onChange={(e) => setAddress(e.target.value)}
              required
            />
          </div>
          <Textarea
            label="Catatan Keahlian / Ketersediaan"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
          />
          <div className="flex items-center gap-2">
            <input
              id="crew-active"
              type="checkbox"
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 rounded border-border"
            />
            <label htmlFor="crew-active" className="text-sm text-foreground">
              Crew aktif dan tersedia untuk penugasan
            </label>
          </div>
          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              {editing ? 'Simpan Perubahan' : 'Simpan Crew'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) softDeleteCrew(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Hapus Crew ke Trash?"
        message={
          <>
            Pindahkan <strong>{deleteTarget?.name}</strong> ke Trash? Crew yang
            masih memiliki penugasan event aktif tidak dapat dihapus.
          </>
        }
        confirmLabel="Hapus Crew"
      />
    </AppShell>
  );
}
