/**
 * Repository Interfaces - Abstraction Layer
 * These define WHAT operations are possible, not HOW they're done
 */

import { Entry, Absence, Config, AppSettings } from './models';

/**
 * Entry Repository Interface
 * Handles all CRUD operations for time log entries
 */
export interface IEntryRepository {
  // Read operations
  getAll(startDate?: string, endDate?: string): Promise<Entry[]>;
  getByDate(date: string): Promise<Entry[]>;
  getById(id: string): Promise<Entry | null>;
  
  // Write operations
  create(entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry>;
  update(id: string, entry: Partial<Entry>): Promise<Entry>;
  delete(id: string): Promise<void>;
  
  // Bulk operations
  bulkCreate(entries: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<Entry[]>;
  bulkDelete(ids: string[]): Promise<void>;
  
  // Sync metadata
  getLastSyncTime(): Promise<string | null>;
  setLastSyncTime(time: string): Promise<void>;
}

/**
 * Absence Repository Interface
 * Handles all CRUD operations for absence/leave requests
 */
export interface IAbsenceRepository {
  // Read operations
  getAll(): Promise<Absence[]>;
  getByStatus(status: 'pending' | 'approved' | 'rejected'): Promise<Absence[]>;
  getById(id: string): Promise<Absence | null>;
  getByDateRange(startDate: string, endDate: string): Promise<Absence[]>;
  
  // Write operations
  create(absence: Omit<Absence, 'id' | 'createdAt' | 'updatedAt'>): Promise<Absence>;
  update(id: string, absence: Partial<Absence>): Promise<Absence>;
  delete(id: string): Promise<void>;
  
  // Status updates
  approve(id: string): Promise<Absence>;
  reject(id: string): Promise<Absence>;
  
  // Sync metadata
  getLastSyncTime(): Promise<string | null>;
  setLastSyncTime(time: string): Promise<void>;
}

/**
 * Config Repository Interface
 * Handles configuration and master data
 */
export interface IConfigRepository {
  // Configuration
  getConfig(): Promise<Config>;
  partialUpdateConfig(config: Partial<Config>): Promise<Config>;
  resetConfigToDefaults(): Promise<Config>;
  
  // Validation
  validateConfig(config: Partial<Config>): Promise<{ valid: boolean; errors?: string[] }>;
  
  // Refresh master data
  refreshMasterData(): Promise<Config>;
  
  // Metadata
  getLastConfigRefreshTime(): Promise<string | null>;
  setLastConfigRefreshTime(time: string): Promise<void>;
}

/**
 * Settings Repository Interface
 * Handles user/app preferences
 */
export interface ISettingsRepository {
  // Read
  getSettings(): Promise<AppSettings>;
  getSetting(key: string): Promise<any>;
  
  // Write
  setSetting(key: string, value: any): Promise<void>;
  updateSettings(settings: Partial<AppSettings>): Promise<AppSettings>;
  
  // Reset
  resetToDefaults(): Promise<AppSettings>;
}

/**
 * Factory for creating repositories
 * Centralizes backend selection logic
 */
export interface IRepositoryFactory {
  createEntryRepository(): IEntryRepository;
  createAbsenceRepository(): IAbsenceRepository;
  createConfigRepository(): IConfigRepository;
  createSettingsRepository(): ISettingsRepository;
}

/**
 * Sync Manager Interface
 * Coordinates syncing between local and backend storage
 */
export interface ISyncManager {
  // Manual sync
  syncAll(): Promise<{ success: boolean; error?: string }>;
  syncEntries(): Promise<{ synced: number; failed: number }>;
  syncAbsences(): Promise<{ synced: number; failed: number }>;
  
  // Scheduled sync
  startAutoSync(intervalMs?: number): void;
  stopAutoSync(): void;
  
  // Status
  getSyncStatus(): Promise<{
    entries: { lastSync: string; pending: number };
    absences: { lastSync: string; pending: number };
    config: { lastSync: string };
  }>;
}

/**
 * Offline Storage Interface
 * Handles local caching layer
 */
export interface IOfflineStorage {
  // Cache operations
  setCache(key: string, data: any, ttlMs?: number): Promise<void>;
  getCache(key: string): Promise<any | null>;
  clearCache(key?: string): Promise<void>;
  
  // Queue for offline changes
  queueChange(operation: 'create' | 'update' | 'delete', data: any): Promise<void>;
  getPendingChanges(): Promise<Array<{ operation: string; data: any }>>;
  clearPendingChanges(): Promise<void>;
  
  // Status
  isCacheStale(key: string): boolean;
}

/**
 * Data Service Interface
 * High-level service combining repositories
 */
export interface IDataService {
  entries: IEntryRepository;
  absences: IAbsenceRepository;
  config: IConfigRepository;
  settings: ISettingsRepository;
  sync: ISyncManager;
  offline: IOfflineStorage;
  
  // Initialization
  initialize(): Promise<void>;
  isInitialized(): boolean;
  
  // Health check
  healthCheck(): Promise<{ healthy: boolean; errors?: string[] }>;
}
