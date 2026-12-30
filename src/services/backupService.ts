import { BRAND_CONFIG } from '@/config/brand';
import type { BackupFileSchema, KitamoDatabase } from '@/types';

export interface BackupPreviewInfo {
  valid: boolean;
  error?: string;
  exportedAt?: string;
  application?: string;
  version?: number;
  counts?: {
    users: number;
    events: number;
    clients: number;
    transactions: number;
    expenses: number;
    vendors: number;
    vendorAssignments: number;
    vendorPayments: number;
    crew: number;
    crewAssignments: number;
    crewPayments: number;
    attendance: number;
    activities: number;
  };
  parsed?: BackupFileSchema;
}

export function createBackupPayload(db: KitamoDatabase): BackupFileSchema {
  return {
    version: db.version || 1,
    application: BRAND_CONFIG.name,
    exportedAt: new Date().toISOString(),
    data: {
      users: db.users,
      roles: db.roles,
      events: db.events,
      clients: db.clients,
      transactions: db.clientPayments,
      expenses: db.expenses,
      vendors: db.vendors,
      vendorAssignments: db.eventVendors,
      vendorPayments: db.vendorPayments,
      crew: db.crew,
      crewAssignments: db.crewAssignments,
      crewPayments: db.crewPayments,
      attendance: db.attendance,
      activities: db.activities,
      settings: db.settings,
    },
  };
}

export function downloadBackupJson(db: KitamoDatabase): BackupFileSchema {
  const payload = createBackupPayload(db);
  const json = JSON.stringify(payload, null, 2);
  const blob = new Blob([json], { type: 'application/json;charset=utf-8' });
  const dateStamp = new Date().toISOString().slice(0, 10);
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `kitamo-organizer-backup-${dateStamp}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
  return payload;
}

export function validateBackupJson(rawText: string): BackupPreviewInfo {
  try {
    const parsed = JSON.parse(rawText) as BackupFileSchema;
    if (!parsed || typeof parsed !== 'object') {
      return { valid: false, error: 'Format file JSON tidak valid.' };
    }
    if (parsed.application !== BRAND_CONFIG.name) {
      return {
        valid: false,
        error: `Aplikasi tidak cocok (terbaca "${parsed.application ?? 'kosong'}", harus "${BRAND_CONFIG.name}").`,
      };
    }
    if (!parsed.data || typeof parsed.data !== 'object') {
      return { valid: false, error: 'Objek "data" tidak ditemukan dalam file backup.' };
    }

    const requiredArrays = [
      'users',
      'events',
      'clients',
      'transactions',
      'expenses',
      'vendors',
      'vendorAssignments',
      'vendorPayments',
      'crew',
      'crewAssignments',
      'crewPayments',
      'attendance',
      'activities',
    ] as const;

    for (const key of requiredArrays) {
      if (!Array.isArray(parsed.data[key])) {
        return {
          valid: false,
          error: `Struktur backup rusak: field "data.${key}" harus berupa array.`,
        };
      }
    }

    return {
      valid: true,
      exportedAt: parsed.exportedAt,
      application: parsed.application,
      version: parsed.version,
      counts: {
        users: parsed.data.users.length,
        events: parsed.data.events.length,
        clients: parsed.data.clients.length,
        transactions: parsed.data.transactions.length,
        expenses: parsed.data.expenses.length,
        vendors: parsed.data.vendors.length,
        vendorAssignments: parsed.data.vendorAssignments.length,
        vendorPayments: parsed.data.vendorPayments.length,
        crew: parsed.data.crew.length,
        crewAssignments: parsed.data.crewAssignments.length,
        crewPayments: parsed.data.crewPayments.length,
        attendance: parsed.data.attendance.length,
        activities: parsed.data.activities.length,
      },
      parsed,
    };
  } catch {
    return {
      valid: false,
      error: 'File tidak dapat dibaca sebagai JSON yang valid.',
    };
  }
}

export function applyBackupToDatabase(
  current: KitamoDatabase,
  backup: BackupFileSchema
): KitamoDatabase {
  return {
    version: backup.version || current.version,
    application: BRAND_CONFIG.name,
    seededAt: current.seededAt,
    users: backup.data.users,
    roles: backup.data.roles && backup.data.roles.length > 0 ? backup.data.roles : current.roles,
    clients: backup.data.clients,
    events: backup.data.events,
    clientPayments: backup.data.transactions,
    expenses: backup.data.expenses,
    vendors: backup.data.vendors,
    eventVendors: backup.data.vendorAssignments,
    vendorPayments: backup.data.vendorPayments,
    crew: backup.data.crew,
    crewAssignments: backup.data.crewAssignments,
    crewPayments: backup.data.crewPayments,
    attendance: backup.data.attendance,
    activities: backup.data.activities,
    settings: backup.data.settings ?? current.settings,
  };
}
