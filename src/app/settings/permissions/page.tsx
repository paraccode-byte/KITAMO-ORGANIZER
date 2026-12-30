'use client';

import React, { useState } from 'react';
import { Save } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card, CardHeader } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Badge } from '@/components/ui/Badge';
import { SettingsSubNav } from '@/features/settings/SettingsSubNav';
import { useKitamo } from '@/features/auth/KitamoContext';
import { ALL_PERMISSIONS } from '@/config/constants';
import type { PermissionKey, RoleId } from '@/types';

export default function RolePermissionsPage() {
  const { db, updateRolePermissions } = useKitamo();
  const [selectedRole, setSelectedRole] = useState<RoleId>('admin');

  const activeRoleObj = db.roles.find((r) => r.id === selectedRole);
  const [draftPerms, setDraftPerms] = useState<PermissionKey[]>(
    activeRoleObj?.permissions ?? []
  );

  const handleSelectRole = (id: RoleId) => {
    setSelectedRole(id);
    const found = db.roles.find((r) => r.id === id);
    setDraftPerms(found?.permissions ?? []);
  };

  const toggle = (key: PermissionKey) => {
    if (selectedRole === 'owner') return;
    setDraftPerms((prev) =>
      prev.includes(key) ? prev.filter((k) => k !== key) : [...prev, key]
    );
  };

  const groups = Array.from(new Set(ALL_PERMISSIONS.map((p) => p.group)));

  return (
    <AppShell
      title="Role & Permissions Matrix"
      subtitle="Konfigurasi hak akses tiap role pada simulasi RBAC frontend."
      requiredPermission="users.manage"
      breadcrumbs={[
        { label: 'Pengaturan', href: '/settings' },
        { label: 'Role & Permissions' },
      ]}
    >
      <SettingsSubNav />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
        <Card className="lg:col-span-4 space-y-2">
          <CardHeader title="Pilih Role" />
          {db.roles.map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => handleSelectRole(r.id)}
              className={`w-full text-left p-3.5 rounded-xl border transition-colors ${
                selectedRole === r.id
                  ? 'border-primary bg-primary/10'
                  : 'border-border hover:bg-muted/40'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="font-semibold text-sm text-foreground">
                  {r.name}
                </span>
                <Badge size="sm" variant="neutral">
                  {r.permissions.length} izin
                </Badge>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                {r.description}
              </p>
            </button>
          ))}
        </Card>

        <Card className="lg:col-span-8">
          <CardHeader
            title={`Hak Akses: ${activeRoleObj?.name}`}
            subtitle={
              selectedRole === 'owner'
                ? 'Owner selalu memiliki kontrol penuh pada seluruh modul.'
                : 'Centang modul dan aksi yang diizinkan untuk role ini.'
            }
            action={
              selectedRole !== 'owner' && (
                <Button
                  size="sm"
                  variant="sage"
                  onClick={() => updateRolePermissions(selectedRole, draftPerms)}
                  leftIcon={<Save className="h-4 w-4" />}
                >
                  Simpan Permissions
                </Button>
              )
            }
          />

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {groups.map((grp) => (
              <div
                key={grp}
                className="p-3.5 rounded-xl border border-border bg-cream/25 dark:bg-muted/15"
              >
                <div className="text-xs font-bold uppercase tracking-wider text-primary mb-2.5">
                  {grp}
                </div>
                <div className="space-y-2">
                  {ALL_PERMISSIONS.filter((p) => p.group === grp).map((p) => (
                    <label
                      key={p.key}
                      className="flex items-center gap-2.5 text-xs cursor-pointer"
                    >
                      <input
                        type="checkbox"
                        disabled={selectedRole === 'owner'}
                        checked={draftPerms.includes(p.key)}
                        onChange={() => toggle(p.key)}
                        className="h-4 w-4 rounded border-border"
                      />
                      <div className="min-w-0">
                        <div className="font-medium text-foreground">
                          {p.label}
                        </div>
                        <div className="text-[10px] text-muted-foreground">
                          {p.key}
                        </div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </AppShell>
  );
}
