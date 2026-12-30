'use client';

import React, { useState } from 'react';
import { Plus, Edit3, Trash2, KeyRound, Power } from 'lucide-react';
import { toast } from 'sonner';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Modal } from '@/components/ui/Modal';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { SettingsSubNav } from '@/features/settings/SettingsSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ALL_PERMISSIONS, ROLE_LABELS } from '@/config/constants';
import type { PermissionKey, RoleId, User } from '@/types';

export default function UsersManagementPage() {
  const {
    db,
    currentUser,
    createUser,
    updateUser,
    deleteUser,
  } = useKitamo();

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<User | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<User | null>(null);

  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [roleId, setRoleId] = useState<RoleId>('admin');
  const [passwordDemo, setPasswordDemo] = useState('kitamo123');
  const [useCustomPerms, setUseCustomPerms] = useState(false);
  const [customPerms, setCustomPerms] = useState<PermissionKey[]>([]);

  const openCreate = () => {
    setEditing(null);
    setName('');
    setUsername('');
    setEmail('');
    setPhone('');
    setRoleId('admin');
    setPasswordDemo('demo123');
    setUseCustomPerms(false);
    setCustomPerms([]);
    setModalOpen(true);
  };

  const openEdit = (u: User) => {
    setEditing(u);
    setName(u.name);
    setUsername(u.username);
    setEmail(u.email);
    setPhone(u.phone ?? '');
    setRoleId(u.roleId);
    setPasswordDemo(u.passwordDemo);
    const hasCustom = Boolean(u.customPermissions?.length);
    setUseCustomPerms(hasCustom);
    const roleDefault =
      db.roles.find((r) => r.id === u.roleId)?.permissions ?? [];
    setCustomPerms(u.customPermissions ?? roleDefault);
    setModalOpen(true);
  };

  const togglePerm = (perm: PermissionKey) => {
    setCustomPerms((prev) =>
      prev.includes(perm) ? prev.filter((p) => p !== perm) : [...prev, perm]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !username.trim() || !email.trim()) {
      toast.error('Nama, username, dan email wajib diisi.');
      return;
    }
    const payload = {
      name: name.trim(),
      username: username.trim(),
      email: email.trim(),
      phone: phone.trim() || undefined,
      roleId,
      passwordDemo: passwordDemo.trim() || 'demo123',
      isActive: editing ? editing.isActive : true,
      customPermissions: useCustomPerms ? customPerms : undefined,
    };
    if (editing) {
      updateUser(editing.id, payload);
    } else {
      createUser(payload);
    }
    setModalOpen(false);
  };

  return (
    <AppShell
      title="Manajemen Pengguna Demo"
      subtitle="Simulasi multi-user: tambah akun, ubah role, hak akses custom, dan reset password demo."
      requiredPermission="users.manage"
      breadcrumbs={[
        { label: 'Pengaturan', href: '/settings' },
        { label: 'Pengguna Demo' },
      ]}
      actions={
        <Button
          variant="sage"
          onClick={openCreate}
          leftIcon={<Plus className="h-4 w-4" />}
        >
          Tambah Pengguna Demo
        </Button>
      }
    >
      <SettingsSubNav />

      <Card noPadding className="overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
              <tr>
                <th className="px-4 py-3">Pengguna</th>
                <th className="px-4 py-3">Username & Pass Demo</th>
                <th className="px-4 py-3">Role</th>
                <th className="px-4 py-3">Hak Akses</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {db.users.map((u) => (
                <tr key={u.id}>
                  <td className="px-4 py-3">
                    <div className="font-semibold text-foreground">
                      {u.name}
                      {currentUser?.id === u.id && (
                        <Badge size="sm" variant="sage" className="ml-2">
                          Sedang Aktif
                        </Badge>
                      )}
                    </div>
                    <div className="text-xs text-muted-foreground">{u.email}</div>
                  </td>
                  <td className="px-4 py-3 text-xs">
                    <div>
                      User: <code className="font-semibold">{u.username}</code>
                    </div>
                    <div className="text-muted-foreground">
                      Pass: <code>{u.passwordDemo}</code>
                    </div>
                  </td>
                  <td className="px-4 py-3">
                    <Badge size="sm" variant="info">
                      {ROLE_LABELS[u.roleId]}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {u.customPermissions?.length
                      ? `Custom (${u.customPermissions.length} izin)`
                      : 'Mengikuti Role'}
                  </td>
                  <td className="px-4 py-3">
                    <Badge
                      size="sm"
                      variant={u.isActive ? 'success' : 'danger'}
                    >
                      {u.isActive ? 'Aktif' : 'Nonaktif'}
                    </Badge>
                  </td>
                  <td className="px-4 py-3 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() =>
                          updateUser(u.id, { passwordDemo: 'kitamo123' })
                        }
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        title="Reset Password Demo ke kitamo123"
                      >
                        <KeyRound className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={currentUser?.id === u.id}
                        onClick={() =>
                          updateUser(u.id, { isActive: !u.isActive })
                        }
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted disabled:opacity-40"
                        title={u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                      >
                        <Power className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openEdit(u)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-foreground hover:bg-muted"
                        title="Edit Pengguna"
                      >
                        <Edit3 className="h-4 w-4" />
                      </button>
                      <button
                        type="button"
                        disabled={currentUser?.id === u.id}
                        onClick={() => setDeleteTarget(u)}
                        className="p-1.5 rounded-lg text-muted-foreground hover:text-status-critical hover:bg-status-critical/10 disabled:opacity-40"
                        title="Hapus Pengguna"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      <Modal
        isOpen={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editing ? 'Edit Pengguna Demo' : 'Tambah Pengguna Demo'}
        maxWidth="2xl"
      >
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <Input
              label="Nama Lengkap"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
            <Input
              label="Username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />
            <Input
              label="Email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
            <Input
              label="Telepon"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
            <Select
              label="Role"
              value={roleId}
              onChange={(e) => setRoleId(e.target.value as RoleId)}
              options={[
                { value: 'owner', label: 'Owner' },
                { value: 'admin', label: 'Admin' },
                { value: 'finance', label: 'Finance' },
                { value: 'crew_coordinator', label: 'Crew Coordinator' },
              ]}
            />
            <Input
              label="Password Demo"
              value={passwordDemo}
              onChange={(e) => setPasswordDemo(e.target.value)}
              required
            />
          </div>

          <div className="pt-2 border-t border-border">
            <div className="flex items-center gap-2 mb-3">
              <input
                id="custom-perms"
                type="checkbox"
                checked={useCustomPerms}
                onChange={(e) => setUseCustomPerms(e.target.checked)}
                className="h-4 w-4 rounded border-border"
              />
              <label
                htmlFor="custom-perms"
                className="text-sm font-medium text-foreground"
              >
                Gunakan hak akses custom (override default role)
              </label>
            </div>
            {useCustomPerms && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 max-h-52 overflow-y-auto p-3 rounded-xl border border-border bg-cream/30 dark:bg-muted/20">
                {ALL_PERMISSIONS.map((p) => (
                  <label
                    key={p.key}
                    className="flex items-center gap-2 text-xs cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={customPerms.includes(p.key)}
                      onChange={() => togglePerm(p.key)}
                      className="h-3.5 w-3.5 rounded border-border"
                    />
                    <span>{p.label}</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button variant="ghost" onClick={() => setModalOpen(false)}>
              Batal
            </Button>
            <Button type="submit" variant="sage">
              {editing ? 'Simpan Perubahan' : 'Buat Pengguna'}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={() => {
          if (deleteTarget) deleteUser(deleteTarget.id);
          setDeleteTarget(null);
        }}
        title="Hapus Pengguna Demo?"
        message={
          <>
            Apakah Anda yakin ingin menghapus akun demo{' '}
            <strong>{deleteTarget?.name}</strong>?
          </>
        }
        confirmLabel="Hapus Pengguna"
      />
    </AppShell>
  );
}
