'use client';

import React, { useMemo, useState } from 'react';
import { History, Trash2, RotateCcw } from 'lucide-react';
import { AppShell } from '@/components/layout/AppShell';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Select } from '@/components/ui/Select';
import { Input } from '@/components/ui/Input';
import { Badge } from '@/components/ui/Badge';
import { ConfirmDialog } from '@/components/ui/ConfirmDialog';
import { EmptyState } from '@/components/ui/EmptyState';
import { useKitamo } from '@/features/auth/KitamoContext';
import { formatDateTimeID } from '@/utils/format';

type TrashEntity = 'events' | 'clients' | 'vendors' | 'crew' | 'expenses';

export default function ActivityAndTrashPage() {
  const { db, restoreTrashedItem, permanentDeleteTrashedItem } = useKitamo();
  const [tab, setTab] = useState<'activity' | 'trash'>('activity');

  const [userFilter, setUserFilter] = useState('');
  const [moduleFilter, setModuleFilter] = useState('');
  const [actionFilter, setActionFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');

  const [permDeleteTarget, setPermDeleteTarget] = useState<{
    entity: TrashEntity;
    id: string;
    label: string;
  } | null>(null);

  const filteredActivities = useMemo(() => {
    return db.activities.filter((a) => {
      if (userFilter && a.userId !== userFilter) return false;
      if (moduleFilter && a.module !== moduleFilter) return false;
      if (actionFilter && a.action !== actionFilter) return false;
      if (dateFilter && !a.timestamp.startsWith(dateFilter)) return false;
      return true;
    });
  }, [db.activities, userFilter, moduleFilter, actionFilter, dateFilter]);

  const trashedItems = useMemo(() => {
    const items: {
      entity: TrashEntity;
      entityLabel: string;
      id: string;
      name: string;
      deletedAt: string;
      deletedBy: string;
    }[] = [];

    for (const ev of db.events) {
      if (ev.deletedAt) {
        items.push({
          entity: 'events',
          entityLabel: 'Event',
          id: ev.id,
          name: ev.name,
          deletedAt: ev.deletedAt,
          deletedBy: ev.deletedBy ?? 'User',
        });
      }
    }
    for (const cl of db.clients) {
      if (cl.deletedAt) {
        items.push({
          entity: 'clients',
          entityLabel: 'Klien',
          id: cl.id,
          name: cl.name,
          deletedAt: cl.deletedAt,
          deletedBy: cl.deletedBy ?? 'User',
        });
      }
    }
    for (const v of db.vendors) {
      if (v.deletedAt) {
        items.push({
          entity: 'vendors',
          entityLabel: 'Vendor',
          id: v.id,
          name: v.name,
          deletedAt: v.deletedAt,
          deletedBy: v.deletedBy ?? 'User',
        });
      }
    }
    for (const cr of db.crew) {
      if (cr.deletedAt) {
        items.push({
          entity: 'crew',
          entityLabel: 'Crew',
          id: cr.id,
          name: cr.name,
          deletedAt: cr.deletedAt,
          deletedBy: cr.deletedBy ?? 'User',
        });
      }
    }
    for (const ex of db.expenses) {
      if (ex.deletedAt) {
        items.push({
          entity: 'expenses',
          entityLabel: 'Pengeluaran',
          id: ex.id,
          name: ex.title,
          deletedAt: ex.deletedAt,
          deletedBy: ex.deletedBy ?? 'User',
        });
      }
    }
    return items.sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  }, [db]);

  return (
    <AppShell
      title="Riwayat Aktivitas & Trash"
      subtitle="Audit trail perubahan data operasional dan pemulihan data terhapus (soft delete)."
      requiredPermission="activity.view"
      breadcrumbs={[{ label: 'Riwayat & Trash' }]}
    >
      <div className="flex gap-2 border-b border-border pb-3 mb-5">
        <button
          type="button"
          onClick={() => setTab('activity')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
            tab === 'activity'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <History className="h-4 w-4" />
          Activity Log ({db.activities.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('trash')}
          className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-sm font-medium ${
            tab === 'trash'
              ? 'bg-primary text-primary-foreground'
              : 'text-muted-foreground hover:bg-muted'
          }`}
        >
          <Trash2 className="h-4 w-4" />
          Trash / Soft Delete ({trashedItems.length})
        </button>
      </div>

      {tab === 'activity' ? (
        <>
          <Card className="mb-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              <Select
                label="Filter User"
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value)}
                placeholder="Semua User"
                options={db.users.map((u) => ({ value: u.id, label: u.name }))}
              />
              <Select
                label="Filter Modul"
                value={moduleFilter}
                onChange={(e) => setModuleFilter(e.target.value)}
                placeholder="Semua Modul"
                options={[
                  { value: 'auth', label: 'Auth' },
                  { value: 'events', label: 'Events' },
                  { value: 'clients', label: 'Clients' },
                  { value: 'finance', label: 'Finance' },
                  { value: 'vendors', label: 'Vendors' },
                  { value: 'crew', label: 'Crew' },
                  { value: 'users', label: 'Users' },
                  { value: 'settings', label: 'Settings' },
                  { value: 'trash', label: 'Trash' },
                ]}
              />
              <Select
                label="Jenis Aktivitas"
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                placeholder="Semua Aktivitas"
                options={[
                  { value: 'create', label: 'Create' },
                  { value: 'update', label: 'Update' },
                  { value: 'delete', label: 'Delete' },
                  { value: 'restore', label: 'Restore' },
                  { value: 'payment', label: 'Payment' },
                  { value: 'status_change', label: 'Status Change' },
                  { value: 'assignment', label: 'Assignment' },
                  { value: 'attendance', label: 'Attendance' },
                  { value: 'login', label: 'Login' },
                  { value: 'logout', label: 'Logout' },
                ]}
              />
              <Input
                label="Tanggal"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
              />
            </div>
          </Card>

          {filteredActivities.length === 0 ? (
            <EmptyState
              title="Tidak ada aktivitas yang cocok"
              description="Ubah filter untuk melihat riwayat lainnya."
            />
          ) : (
            <Card noPadding className="overflow-hidden">
              <div className="divide-y divide-border">
                {filteredActivities.map((act) => (
                  <div
                    key={act.id}
                    className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 flex-wrap mb-1">
                        <Badge size="sm" variant="sage">
                          {act.module}
                        </Badge>
                        <Badge size="sm" variant="neutral">
                          {act.action}
                        </Badge>
                        <span className="text-xs font-semibold text-foreground">
                          {act.userName} ({act.userRole})
                        </span>
                      </div>
                      <p className="text-sm text-foreground">
                        {act.description}
                      </p>
                    </div>
                    <div className="text-xs text-muted-foreground whitespace-nowrap">
                      {formatDateTimeID(act.timestamp)}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          )}
        </>
      ) : trashedItems.length === 0 ? (
        <EmptyState
          title="Trash Kosong"
          description="Belum ada data yang dihapus sementara (soft delete)."
        />
      ) : (
        <Card noPadding className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="bg-cream/60 dark:bg-muted/30 text-xs uppercase text-muted-foreground border-b border-border">
                <tr>
                  <th className="px-4 py-3">Tipe</th>
                  <th className="px-4 py-3">Nama / Judul</th>
                  <th className="px-4 py-3">Dihapus Oleh</th>
                  <th className="px-4 py-3">Waktu Dihapus</th>
                  <th className="px-4 py-3 text-right">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {trashedItems.map((item) => (
                  <tr key={`${item.entity}-${item.id}`}>
                    <td className="px-4 py-3">
                      <Badge size="sm" variant="neutral">
                        {item.entityLabel}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 font-semibold text-foreground">
                      {item.name}
                    </td>
                    <td className="px-4 py-3 text-xs">{item.deletedBy}</td>
                    <td className="px-4 py-3 text-xs">
                      {formatDateTimeID(item.deletedAt)}
                    </td>
                    <td className="px-4 py-3 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() =>
                            restoreTrashedItem(item.entity, item.id)
                          }
                          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                          Restore
                        </Button>
                        <Button
                          size="sm"
                          variant="danger"
                          onClick={() =>
                            setPermDeleteTarget({
                              entity: item.entity,
                              id: item.id,
                              label: item.name,
                            })
                          }
                        >
                          Hapus Permanen
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={Boolean(permDeleteTarget)}
        onClose={() => setPermDeleteTarget(null)}
        onConfirm={() => {
          if (permDeleteTarget) {
            permanentDeleteTrashedItem(
              permDeleteTarget.entity,
              permDeleteTarget.id
            );
          }
          setPermDeleteTarget(null);
        }}
        title="Hapus Data Permanen?"
        message={
          <>
            Data <strong>{permDeleteTarget?.label}</strong> akan dihapus
            permanen dari local storage beserta relasi turunannya dan tidak
            dapat dipulihkan lagi.
          </>
        }
        confirmLabel="Hapus Permanen"
      />
    </AppShell>
  );
}
