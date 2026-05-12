/**
 * Google Sheets Repository Implementations
 * Production-ready implementations for Google Sheets backend
 */

import { IEntryRepository, IAbsenceRepository, IConfigRepository, ISettingsRepository } from './interfaces';
import { Entry, Absence, Config, AppSettings, MasterItem } from '../models';

interface GoogleSheetsConfig {
  spreadsheetId: string;
  apiEndpoint: string; // Netlify Function endpoint
  apiKey?: string; // Optional API key for authentication
}

/**
 * Google Sheets Entry Repository
 * Uses Netlify Functions as API proxy to Google Sheets API
 */
export class GoogleSheetsEntryRepository implements IEntryRepository {
  private config: GoogleSheetsConfig;
  private cache: Map<string, Entry> = new Map();
  private lastSyncTime: string | null = null;

  constructor(config: GoogleSheetsConfig) {
    this.config = config;
  }

  async getAll(startDate?: string, endDate?: string): Promise<Entry[]> {
    try {
      const params = new URLSearchParams();
      if (startDate) params.append('startDate', startDate);
      if (endDate) params.append('endDate', endDate);

      const response = await fetch(
        `${this.config.apiEndpoint}/entries?${params}`,
        {
          headers: this.getHeaders()
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      // Update cache
      data.entries?.forEach((entry: Entry) => {
        this.cache.set(entry.id, entry);
      });

      return data.entries || [];
    } catch (error) {
      console.error('Failed to get entries:', error);
      // Return cached data if available
      return Array.from(this.cache.values());
    }
  }

  async getByDate(date: string): Promise<Entry[]> {
    const all = await this.getAll(date, date);
    return all.filter(e => e.date === date);
  }

  async getById(id: string): Promise<Entry | null> {
    // Check cache first
    if (this.cache.has(id)) {
      return this.cache.get(id) || null;
    }

    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries/${id}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) return null;

      const data = await response.json();
      const entry = data.entry;

      if (entry) {
        this.cache.set(id, entry);
      }

      return entry || null;
    } catch (error) {
      console.error(`Failed to get entry ${id}:`, error);
      return null;
    }
  }

  async create(entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries`,
        {
          method: 'POST',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(entry)
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const newEntry = data.entry;

      // Update cache
      this.cache.set(newEntry.id, newEntry);

      return newEntry;
    } catch (error) {
      console.error('Failed to create entry:', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<Entry>): Promise<Entry> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries/${id}`,
        {
          method: 'PUT',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const updatedEntry = data.entry;

      // Update cache
      this.cache.set(id, updatedEntry);

      return updatedEntry;
    } catch (error) {
      console.error(`Failed to update entry ${id}:`, error);
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries/${id}`,
        {
          method: 'DELETE',
          headers: this.getHeaders()
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      // Remove from cache
      this.cache.delete(id);
    } catch (error) {
      console.error(`Failed to delete entry ${id}:`, error);
      throw error;
    }
  }

  async bulkCreate(entries: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<Entry[]> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries/bulk`,
        {
          method: 'POST',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ entries })
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const newEntries = data.entries || [];

      // Update cache
      newEntries.forEach((e: Entry) => {
        this.cache.set(e.id, e);
      });

      return newEntries;
    } catch (error) {
      console.error('Failed to bulk create entries:', error);
      throw error;
    }
  }

  async bulkDelete(ids: string[]): Promise<void> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/entries/bulk`,
        {
          method: 'DELETE',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify({ ids })
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      // Remove from cache
      ids.forEach(id => this.cache.delete(id));
    } catch (error) {
      console.error('Failed to bulk delete entries:', error);
      throw error;
    }
  }

  async getLastSyncTime(): Promise<string | null> {
    if (!this.lastSyncTime) {
      this.lastSyncTime = localStorage.getItem('entries_last_sync');
    }
    return this.lastSyncTime;
  }

  async setLastSyncTime(time: string): Promise<void> {
    this.lastSyncTime = time;
    localStorage.setItem('entries_last_sync', time);
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }
    return headers;
  }
}

/**
 * Google Sheets Absence Repository
 */
export class GoogleSheetsAbsenceRepository implements IAbsenceRepository {
  private config: GoogleSheetsConfig;
  private cache: Map<string, Absence> = new Map();
  private lastSyncTime: string | null = null;

  constructor(config: GoogleSheetsConfig) {
    this.config = config;
  }

  async getAll(): Promise<Absence[]> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/absences`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();

      // Update cache
      data.absences?.forEach((absence: Absence) => {
        this.cache.set(absence.id, absence);
      });

      return data.absences || [];
    } catch (error) {
      console.error('Failed to get absences:', error);
      return Array.from(this.cache.values());
    }
  }

  async getByStatus(status: 'pending' | 'approved' | 'rejected'): Promise<Absence[]> {
    const all = await this.getAll();
    return all.filter(a => a.status === status);
  }

  async getById(id: string): Promise<Absence | null> {
    if (this.cache.has(id)) {
      return this.cache.get(id) || null;
    }

    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/absences/${id}`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) return null;

      const data = await response.json();
      const absence = data.absence;

      if (absence) {
        this.cache.set(id, absence);
      }

      return absence || null;
    } catch (error) {
      console.error(`Failed to get absence ${id}:`, error);
      return null;
    }
  }

  async getByDateRange(startDate: string, endDate: string): Promise<Absence[]> {
    const all = await this.getAll();
    return all.filter(a =>
      a.startDate <= endDate && a.endDate >= startDate
    );
  }

  async create(absence: Omit<Absence, 'id' | 'createdAt' | 'updatedAt'>): Promise<Absence> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/absences`,
        {
          method: 'POST',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(absence)
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const newAbsence = data.absence;

      this.cache.set(newAbsence.id, newAbsence);

      return newAbsence;
    } catch (error) {
      console.error('Failed to create absence:', error);
      throw error;
    }
  }

  async update(id: string, updates: Partial<Absence>): Promise<Absence> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/absences/${id}`,
        {
          method: 'PUT',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      const updatedAbsence = data.absence;

      this.cache.set(id, updatedAbsence);

      return updatedAbsence;
    } catch (error) {
      console.error(`Failed to update absence ${id}:`, error);
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/absences/${id}`,
        {
          method: 'DELETE',
          headers: this.getHeaders()
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      this.cache.delete(id);
    } catch (error) {
      console.error(`Failed to delete absence ${id}:`, error);
      throw error;
    }
  }

  async approve(id: string): Promise<Absence> {
    return this.update(id, { status: 'approved' });
  }

  async reject(id: string): Promise<Absence> {
    return this.update(id, { status: 'rejected' });
  }

  async getLastSyncTime(): Promise<string | null> {
    if (!this.lastSyncTime) {
      this.lastSyncTime = localStorage.getItem('absences_last_sync');
    }
    return this.lastSyncTime;
  }

  async setLastSyncTime(time: string): Promise<void> {
    this.lastSyncTime = time;
    localStorage.setItem('absences_last_sync', time);
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }
    return headers;
  }
}

/**
 * Google Sheets Config Repository
 */
export class GoogleSheetsConfigRepository implements IConfigRepository {
  private config: GoogleSheetsConfig;
  private cache: Config | null = null;
  private lastRefreshTime: string | null = null;

  constructor(config: GoogleSheetsConfig) {
    this.config = config;
  }

  async getConfig(): Promise<Config> {
    if (this.cache && !this.isCacheStale()) {
      return this.cache;
    }

    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/config`,
        { headers: this.getHeaders() }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      this.cache = data.config;
      this.lastRefreshTime = new Date().toISOString();

      return this.cache;
    } catch (error) {
      console.error('Failed to get config:', error);
      // Return default config if API fails
      return this.getDefaultConfig();
    }
  }

  async partialUpdateConfig(updates: Partial<Config>): Promise<Config> {
    try {
      const response = await fetch(
        `${this.config.apiEndpoint}/config`,
        {
          method: 'PATCH',
          headers: { ...this.getHeaders(), 'Content-Type': 'application/json' },
          body: JSON.stringify(updates)
        }
      );

      if (!response.ok) throw new Error(`HTTP ${response.status}`);

      const data = await response.json();
      this.cache = data.config;
      this.lastRefreshTime = new Date().toISOString();

      return this.cache;
    } catch (error) {
      console.error('Failed to update config:', error);
      throw error;
    }
  }

  async resetConfigToDefaults(): Promise<Config> {
    const defaultConfig = this.getDefaultConfig();
    return this.partialUpdateConfig(defaultConfig);
  }

  async validateConfig(config: Partial<Config>): Promise<{ valid: boolean; errors?: string[] }> {
    const errors: string[] = [];

    if (config.dailyTargetMinutes && (config.dailyTargetMinutes < 0 || config.dailyTargetMinutes > 1440)) {
      errors.push('Daily target must be between 0 and 1440 minutes');
    }

    if (config.weeklyTargetMinutes && (config.weeklyTargetMinutes < 0 || config.weeklyTargetMinutes > 10080)) {
      errors.push('Weekly target must be between 0 and 10080 minutes');
    }

    if (config.projects) {
      config.projects.forEach((project, index) => {
        if (!project.id || !project.name) {
          errors.push(`Project ${index + 1} missing id or name`);
        }
      });
    }

    return { valid: errors.length === 0, errors: errors.length > 0 ? errors : undefined };
  }

  async refreshMasterData(): Promise<Config> {
    // Force refresh by clearing cache
    this.cache = null;
    return this.getConfig();
  }

  async getLastConfigRefreshTime(): Promise<string | null> {
    return this.lastRefreshTime;
  }

  async setLastConfigRefreshTime(time: string): Promise<void> {
    this.lastRefreshTime = time;
  }

  private isCacheStale(): boolean {
    if (!this.lastRefreshTime) return true;
    const cacheAge = Date.now() - new Date(this.lastRefreshTime).getTime();
    return cacheAge > 24 * 60 * 60 * 1000; // 24 hours
  }

  private getDefaultConfig(): Config {
    return {
      dailyTargetMinutes: 480,
      weeklyTargetMinutes: 2400,
      projects: [
        { id: 'pa', name: 'Project Alpha', code: 'PA', active: true },
        { id: 'pb', name: 'Project Beta', code: 'PB', active: true },
        { id: 'pg', name: 'Project Gamma', code: 'PG', active: true },
        { id: 'admin1', name: 'Learning & Development', code: 'L&D', active: true },
        { id: 'admin2', name: 'Admin', code: 'ADM', active: true },
        { id: 'admin3', name: 'Others', code: 'OTH', active: true },
      ],
      activities: [
        { id: 'dev', name: 'Tasks and Collaboration', code: 'DEV', active: true },
        { id: 'meeting', name: 'Meeting', code: 'MTG', active: true },
        { id: 'planning', name: 'Planning', code: 'PLN', active: true },
        { id: 'docs', name: 'Documentation', code: 'DOC', active: true },
        { id: 'training', name: 'Training', code: 'TRN', active: true },
        { id: 'other', name: 'Others', code: 'OTH', active: true },
      ],
      holidays: [
        { date: '2026-05-01', name: 'Labour Day' },
        { date: '2026-05-14', name: 'Ascension Day' },
        { date: '2026-05-25', name: 'Whit Monday' },
        { date: '2026-06-04', name: 'Corpus Christi' },
      ],
      approvers: [
        { id: 'manager1', name: 'John Manager', code: 'JM', active: true },
        { id: 'manager2', name: 'Jane Supervisor', code: 'JS', active: true },
      ],
    };
  }

  private getHeaders(): Record<string, string> {
    const headers: Record<string, string> = {};
    if (this.config.apiKey) {
      headers['Authorization'] = `Bearer ${this.config.apiKey}`;
    }
    return headers;
  }
}

/**
 * Local Storage Settings Repository
 * Settings are stored locally in browser
 */
export class LocalStorageSettingsRepository implements ISettingsRepository {
  private readonly STORAGE_KEY = 'timetracker_settings';

  async getSettings(): Promise<AppSettings> {
    try {
      const stored = localStorage.getItem(this.STORAGE_KEY);
      if (!stored) return this.getDefaults();

      const settings = JSON.parse(stored);
      return { ...this.getDefaults(), ...settings };
    } catch (error) {
      console.error('Failed to load settings:', error);
      return this.getDefaults();
    }
  }

  async getSetting(key: string): Promise<any> {
    const settings = await this.getSettings();
    return settings[key];
  }

  async setSetting(key: string, value: any): Promise<void> {
    const settings = await this.getSettings();
    settings[key] = value;
    await this.saveSettings(settings);
  }

  async updateSettings(updates: Partial<AppSettings>): Promise<AppSettings> {
    const current = await this.getSettings();
    const updated = { ...current, ...updates };
    await this.saveSettings(updated);
    return updated;
  }

  async resetToDefaults(): Promise<AppSettings> {
    const defaults = this.getDefaults();
    await this.saveSettings(defaults);
    return defaults;
  }

  private async saveSettings(settings: AppSettings): Promise<void> {
    try {
      localStorage.setItem(this.STORAGE_KEY, JSON.stringify(settings));
    } catch (error) {
      console.error('Failed to save settings:', error);
      throw error;
    }
  }

  private getDefaults(): AppSettings {
    return {
      theme: 'dark',
      language: 'en',
      timezone: 'Europe/Berlin',
      requireRestComment: true,
    };
  }
}

/* ============================================
   ALTERNATIVE IMPLEMENTATIONS (pseudocode)
   ============================================ */

/**
 * Firebase Implementation
 * (same interface, different internals)
 */
export class FirebaseEntryRepository implements IEntryRepository {
  private db: any; // Firebase Firestore instance
  
  async getAll(startDate?: string, endDate?: string): Promise<Entry[]> {
    // Implementation using Firebase SDK
    // const query = this.db.collection('entries');
    // if (startDate) query = query.where('date', '>=', startDate);
    // return query.get().then(snapshot => ...);
  }
  
  // ... other methods with Firebase implementation
  async create(entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry> {
    throw new Error('Not implemented');
  }
  async update(id: string, entry: Partial<Entry>): Promise<Entry> {
    throw new Error('Not implemented');
  }
  async delete(id: string): Promise<void> {
    throw new Error('Not implemented');
  }
  async getByDate(date: string): Promise<Entry[]> {
    throw new Error('Not implemented');
  }
  async getById(id: string): Promise<Entry | null> {
    throw new Error('Not implemented');
  }
  async bulkCreate(entries: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<Entry[]> {
    throw new Error('Not implemented');
  }
  async bulkDelete(ids: string[]): Promise<void> {
    throw new Error('Not implemented');
  }
  async getLastSyncTime(): Promise<string | null> {
    throw new Error('Not implemented');
  }
  async setLastSyncTime(time: string): Promise<void> {
    throw new Error('Not implemented');
  }
}

/**
 * PostgreSQL Implementation
 * (same interface, different internals)
 */
export class PostgresEntryRepository implements IEntryRepository {
  private connection: any; // Database connection
  
  async getAll(startDate?: string, endDate?: string): Promise<Entry[]> {
    // Implementation using SQL
    // const query = 'SELECT * FROM entries';
    // if (startDate) query += ` WHERE date >= $1`;
    // return this.connection.query(query, [startDate]);
  }
  
  // ... other methods with SQL implementation
  async create(entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry> {
    throw new Error('Not implemented');
  }
  async update(id: string, entry: Partial<Entry>): Promise<Entry> {
    throw new Error('Not implemented');
  }
  async delete(id: string): Promise<void> {
    throw new Error('Not implemented');
  }
  async getByDate(date: string): Promise<Entry[]> {
    throw new Error('Not implemented');
  }
  async getById(id: string): Promise<Entry | null> {
    throw new Error('Not implemented');
  }
  async bulkCreate(entries: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>[]): Promise<Entry[]> {
    throw new Error('Not implemented');
  }
  async bulkDelete(ids: string[]): Promise<void> {
    throw new Error('Not implemented');
  }
  async getLastSyncTime(): Promise<string | null> {
    throw new Error('Not implemented');
  }
  async setLastSyncTime(time: string): Promise<void> {
    throw new Error('Not implemented');
  }
}
