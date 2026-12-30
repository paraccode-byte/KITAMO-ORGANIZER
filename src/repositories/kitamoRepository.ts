import { storageAdapter, type AuthSession } from './storageAdapter';
import type { KitamoDatabase } from '@/types';

export const kitamoRepository = {
  readAll(): KitamoDatabase {
    return storageAdapter.getDatabase();
  },

  writeAll(db: KitamoDatabase): void {
    storageAdapter.saveDatabase(db);
  },

  update(updater: (current: KitamoDatabase) => KitamoDatabase): KitamoDatabase {
    const current = storageAdapter.getDatabase();
    const next = updater(current);
    storageAdapter.saveDatabase(next);
    return next;
  },

  resetToSeed(): KitamoDatabase {
    return storageAdapter.resetDatabase();
  },

  getSession(): AuthSession | null {
    return storageAdapter.getSession();
  },

  saveSession(session: AuthSession): void {
    storageAdapter.saveSession(session);
  },

  clearSession(): void {
    storageAdapter.clearSession();
  },
};
