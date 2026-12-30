import { createSeedDatabase } from '@/data/seedData';
import type { KitamoDatabase } from '@/types';

const DB_STORAGE_KEY = 'kitamo_organizer_db_v1';
const SESSION_STORAGE_KEY = 'kitamo_organizer_session_v1';

export interface AuthSession {
  userId: string;
  loggedInAt: string;
  lastActiveAt: string;
}

export interface StorageAdapter {
  getDatabase(): KitamoDatabase;
  saveDatabase(db: KitamoDatabase): void;
  resetDatabase(): KitamoDatabase;
  getSession(): AuthSession | null;
  saveSession(session: AuthSession): void;
  clearSession(): void;
}

export class LocalStorageAdapter implements StorageAdapter {
  private memoryFallback: KitamoDatabase | null = null;

  getDatabase(): KitamoDatabase {
    if (typeof window === 'undefined') {
      if (!this.memoryFallback) {
        this.memoryFallback = createSeedDatabase();
      }
      return this.memoryFallback;
    }

    try {
      const raw = window.localStorage.getItem(DB_STORAGE_KEY);
      if (!raw) {
        const seeded = createSeedDatabase();
        this.saveDatabase(seeded);
        return seeded;
      }
      const parsed = JSON.parse(raw) as KitamoDatabase;
      if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.events)) {
        const seeded = createSeedDatabase();
        this.saveDatabase(seeded);
        return seeded;
      }
      return parsed;
    } catch {
      const seeded = createSeedDatabase();
      this.saveDatabase(seeded);
      return seeded;
    }
  }

  saveDatabase(db: KitamoDatabase): void {
    this.memoryFallback = db;
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(DB_STORAGE_KEY, JSON.stringify(db));
    } catch (error) {
      console.error('Gagal menyimpan database ke localStorage:', error);
    }
  }

  resetDatabase(): KitamoDatabase {
    const seeded = createSeedDatabase();
    this.saveDatabase(seeded);
    return seeded;
  }

  getSession(): AuthSession | null {
    if (typeof window === 'undefined') return null;
    try {
      const raw = window.localStorage.getItem(SESSION_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AuthSession;
    } catch {
      return null;
    }
  }

  saveSession(session: AuthSession): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(session));
    } catch (error) {
      console.error('Gagal menyimpan session:', error);
    }
  }

  clearSession(): void {
    if (typeof window === 'undefined') return;
    try {
      window.localStorage.removeItem(SESSION_STORAGE_KEY);
    } catch {
      // ignore
    }
  }
}

export const storageAdapter: StorageAdapter = new LocalStorageAdapter();
