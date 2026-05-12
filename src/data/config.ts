/**
 * Repository Factory & Configuration
 * Centralizes backend selection and initialization
 */

import {
  IEntryRepository,
  IAbsenceRepository,
  IConfigRepository,
  ISettingsRepository,
  IRepositoryFactory,
  ISyncManager,
  IOfflineStorage,
  IDataService
} from './repositories/interfaces';

// Import implementations
import {
  GoogleSheetsEntryRepository,
  GoogleSheetsAbsenceRepository,
  GoogleSheetsConfigRepository,
  LocalStorageSettingsRepository
} from './repositories/implementations.example';

/**
 * Global Configuration
 * Define your backend choice here
 */
export const DataConfig = {
  // ⚙️ MAIN SETTING: Change this to switch backends
  backend: 'google-sheets' as 'google-sheets' | 'firebase' | 'postgres',

  // Google Sheets Configuration
  googleSheets: {
    spreadsheetId: 'YOUR_GOOGLE_SHEET_ID',
    // Use localhost for local development, production URL for deployed app
    apiEndpoint: window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1'
      ? 'http://localhost:8888/.netlify/functions'
      : 'https://your-netlify-site.netlify.app/.netlify/functions',
    // Optional API key for authentication (if needed)
    apiKey: undefined, // Set this if you implement authentication
  },

  // Firebase Configuration
  firebase: {
    projectId: 'your-firebase-project',
    apiKey: 'YOUR_FIREBASE_API_KEY',
    authDomain: 'your-project.firebaseapp.com',
    databaseURL: 'https://your-project.firebaseio.com',
    storageBucket: 'your-project.appspot.com',
  },

  // PostgreSQL Configuration
  postgres: {
    host: 'localhost',
    port: 5432,
    database: 'timetracker',
    user: 'postgres',
    password: 'password', // Use env variables in production!
    ssl: false,
  },

  // Sync & Cache Settings
  sync: {
    // How often to automatically sync (milliseconds)
    autoSyncInterval: 5 * 60 * 1000, // 5 minutes
    
    // How long to cache master data
    configCacheTTL: 24 * 60 * 60 * 1000, // 24 hours
    
    // Enable offline-first mode
    offlineMode: true,
    
    // Retry failed syncs
    maxRetries: 3,
    retryDelayMs: 1000,
  },

  // Feature Flags
  features: {
    // Use local caching for offline support
    useLocalCache: true,
    
    // Queue changes when offline
    queueOfflineChanges: true,
    
    // Enable activity logging
    logActivity: true,
    
    // Enable data validation
    validateBeforeSave: true,
  },

  // Default Master Data (if sync fails)
  defaults: {
    projects: [
      { id: 'pa', name: 'Project Alpha', code: 'PA' },
      { id: 'pb', name: 'Project Beta', code: 'PB' },
      { id: 'pg', name: 'Project Gamma', code: 'PG' },
      { id: 'admin1', name: 'Learning & Development', code: 'L&D' },
      { id: 'admin2', name: 'Admin', code: 'ADM' },
      { id: 'admin3', name: 'Others', code: 'OTH' },
    ],
    activities: [
      { id: 'dev', name: 'Tasks and Collaboration', code: 'DEV' },
      { id: 'meeting', name: 'Meeting', code: 'MTG' },
      { id: 'planning', name: 'Planning', code: 'PLN' },
      { id: 'docs', name: 'Documentation', code: 'DOC' },
      { id: 'training', name: 'Training', code: 'TRN' },
      { id: 'other', name: 'Others', code: 'OTH' },
    ],
    holidays: [
      { date: '2026-05-01', name: 'Labour Day' },
      { date: '2026-05-14', name: 'Ascension Day' },
      { date: '2026-05-25', name: 'Whit Monday' },
      { date: '2026-06-04', name: 'Corpus Christi' },
    ],
  },

  // User Settings Defaults
  userDefaults: {
    dailyTargetMinutes: 480, // 8 hours
    weeklyTargetMinutes: 2400, // 40 hours
    theme: 'dark',
    timezone: 'Europe/Berlin',
    requireRestComment: true,
  },
};

/**
 * Repository Factory
 * Creates and returns appropriate repository implementations
 */
export class RepositoryFactory implements IRepositoryFactory {
  private backend: string;

  constructor(backend?: string) {
    this.backend = backend || DataConfig.backend;
  }

  /**
   * Create Entry Repository
   */
  createEntryRepository(): IEntryRepository {
    switch (this.backend) {
      case 'google-sheets':
        return this.createGoogleSheetsEntryRepo();
      case 'firebase':
        return this.createFirebaseEntryRepo();
      case 'postgres':
        return this.createPostgresEntryRepo();
      default:
        throw new Error(`Unknown backend: ${this.backend}`);
    }
  }

  /**
   * Create Absence Repository
   */
  createAbsenceRepository(): IAbsenceRepository {
    switch (this.backend) {
      case 'google-sheets':
        return this.createGoogleSheetsAbsenceRepo();
      case 'firebase':
        return this.createFirebaseAbsenceRepo();
      case 'postgres':
        return this.createPostgresAbsenceRepo();
      default:
        throw new Error(`Unknown backend: ${this.backend}`);
    }
  }

  /**
   * Create Config Repository
   */
  createConfigRepository(): IConfigRepository {
    switch (this.backend) {
      case 'google-sheets':
        return this.createGoogleSheetsConfigRepo();
      case 'firebase':
        return this.createFirebaseConfigRepo();
      case 'postgres':
        return this.createPostgresConfigRepo();
      default:
        throw new Error(`Unknown backend: ${this.backend}`);
    }
  }

  /**
   * Create Settings Repository
   */
  createSettingsRepository(): ISettingsRepository {
    // Settings are always local (browser-based)
    return this.createLocalSettingsRepo();
  }

  // ========== Google Sheets Implementations ==========
  private createGoogleSheetsEntryRepo(): IEntryRepository {
    return new GoogleSheetsEntryRepository({
      spreadsheetId: DataConfig.googleSheets.spreadsheetId,
      apiEndpoint: DataConfig.googleSheets.apiEndpoint,
      apiKey: DataConfig.googleSheets.apiKey
    });
  }

  private createGoogleSheetsAbsenceRepo(): IAbsenceRepository {
    return new GoogleSheetsAbsenceRepository({
      spreadsheetId: DataConfig.googleSheets.spreadsheetId,
      apiEndpoint: DataConfig.googleSheets.apiEndpoint,
      apiKey: DataConfig.googleSheets.apiKey
    });
  }

  private createGoogleSheetsConfigRepo(): IConfigRepository {
    return new GoogleSheetsConfigRepository({
      spreadsheetId: DataConfig.googleSheets.spreadsheetId,
      apiEndpoint: DataConfig.googleSheets.apiEndpoint,
      apiKey: DataConfig.googleSheets.apiKey
    });
  }

  // ========== Firebase Implementations ==========
  private createFirebaseEntryRepo(): IEntryRepository {
    // import { FirebaseEntryRepository } from './implementations/firebase';
    // return new FirebaseEntryRepository(DataConfig.firebase);
    throw new Error('Firebase implementation not yet created');
  }

  private createFirebaseAbsenceRepo(): IAbsenceRepository {
    throw new Error('Firebase implementation not yet created');
  }

  private createFirebaseConfigRepo(): IConfigRepository {
    throw new Error('Firebase implementation not yet created');
  }

  // ========== PostgreSQL Implementations ==========
  private createPostgresEntryRepo(): IEntryRepository {
    // import { PostgresEntryRepository } from './implementations/postgres';
    // return new PostgresEntryRepository(DataConfig.postgres);
    throw new Error('PostgreSQL implementation not yet created');
  }

  private createPostgresAbsenceRepo(): IAbsenceRepository {
    throw new Error('PostgreSQL implementation not yet created');
  }

  private createPostgresConfigRepo(): IConfigRepository {
    throw new Error('PostgreSQL implementation not yet created');
  }

  // ========== Local (Browser) Implementations ==========
  private createLocalSettingsRepo(): ISettingsRepository {
    return new LocalStorageSettingsRepository();
  }
}

/**
 * Data Service Factory
 * Creates a complete data service with all repositories
 */
export class DataServiceFactory {
  static createDataService(backend?: string): IDataService {
    const factory = new RepositoryFactory(backend);

    return {
      entries: factory.createEntryRepository(),
      absences: factory.createAbsenceRepository(),
      config: factory.createConfigRepository(),
      settings: factory.createSettingsRepository(),
      sync: new SyncManager(factory),
      offline: new OfflineStorageManager(),
      
      async initialize() {
        // Load config
        await this.config.getConfig();
        // Load settings
        await this.settings.getSettings();
        // Load initial data
        await this.entries.getAll();
        // Start auto-sync
        this.sync.startAutoSync();
      },

      isInitialized(): boolean {
        return true; // TODO: implement proper state tracking
      },

      async healthCheck() {
        // Verify all systems operational
        return { healthy: true };
      },
    };
  }
}

/**
 * Placeholder Implementations (to be replaced)
 */
class SyncManager implements ISyncManager {
  constructor(factory: RepositoryFactory) {}

  async syncAll() {
    return { success: true };
  }

  async syncEntries() {
    return { synced: 0, failed: 0 };
  }

  async syncAbsences() {
    return { synced: 0, failed: 0 };
  }

  startAutoSync(intervalMs?: number) {}
  stopAutoSync() {}

  async getSyncStatus() {
    return {
      entries: { lastSync: new Date().toISOString(), pending: 0 },
      absences: { lastSync: new Date().toISOString(), pending: 0 },
      config: { lastSync: new Date().toISOString() },
    };
  }
}

class OfflineStorageManager implements IOfflineStorage {
  async setCache(key: string, data: any, ttlMs?: number) {}
  async getCache(key: string) {
    return null;
  }
  async clearCache(key?: string) {}
  async queueChange(operation: 'create' | 'update' | 'delete', data: any) {}
  async getPendingChanges() {
    return [];
  }
  async clearPendingChanges() {}
  isCacheStale(key: string): boolean {
    return true;
  }
}

// EXPORT FOR USE IN APP
export const dataService = DataServiceFactory.createDataService();
