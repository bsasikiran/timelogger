/**
 * Repository Implementations
 * Concrete implementations for different backends
 */

import { ApiResponse } from '../models/index.js';

/**
 * Google Sheets Entry Repository
 */
export class GoogleSheetsEntryRepository {
  constructor(config) {
    this.spreadsheetId = config.spreadsheetId;
    this.apiEndpoint = config.apiEndpoint;
    this.apiKey = config.apiKey;
  }

  async getEntries(userId, startDate, endDate) {
    try {
      const params = new URLSearchParams({
        spreadsheetId: this.spreadsheetId,
        userId: userId || '',
        startDate: startDate || '',
        endDate: endDate || '',
      });

      const response = await fetch(`${this.apiEndpoint}/entries?${params}`, {
        method: 'GET',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error fetching entries:', error);
      return ApiResponse.error(error, 'Failed to fetch time entries');
    }
  }

  async saveEntry(entry) {
    try {
      const response = await fetch(`${this.apiEndpoint}/entries`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
          entry,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error saving entry:', error);
      return ApiResponse.error(error, 'Failed to save time entry');
    }
  }

  async updateEntry(entryId, updates) {
    try {
      const response = await fetch(`${this.apiEndpoint}/entries/${entryId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
          updates,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error updating entry:', error);
      return ApiResponse.error(error, 'Failed to update time entry');
    }
  }

  async deleteEntry(entryId) {
    try {
      const response = await fetch(`${this.apiEndpoint}/entries/${entryId}`, {
        method: 'DELETE',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return ApiResponse.success({ deleted: true });
    } catch (error) {
      console.error('Error deleting entry:', error);
      return ApiResponse.error(error, 'Failed to delete time entry');
    }
  }
}

/**
 * Google Sheets Absence Repository
 */
export class GoogleSheetsAbsenceRepository {
  constructor(config) {
    this.spreadsheetId = config.spreadsheetId;
    this.apiEndpoint = config.apiEndpoint;
    this.apiKey = config.apiKey;
  }

  async getAbsences(userId, startDate, endDate) {
    try {
      const params = new URLSearchParams({
        spreadsheetId: this.spreadsheetId,
        userId: userId || '',
        startDate: startDate || '',
        endDate: endDate || '',
      });

      const response = await fetch(`${this.apiEndpoint}/absences?${params}`, {
        method: 'GET',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error fetching absences:', error);
      return ApiResponse.error(error, 'Failed to fetch absences');
    }
  }

  async saveAbsence(absence) {
    try {
      const response = await fetch(`${this.apiEndpoint}/absences`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
          absence,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error saving absence:', error);
      return ApiResponse.error(error, 'Failed to save absence');
    }
  }

  async updateAbsence(absenceId, updates) {
    try {
      const response = await fetch(`${this.apiEndpoint}/absences/${absenceId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
          updates,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error updating absence:', error);
      return ApiResponse.error(error, 'Failed to update absence');
    }
  }

  async deleteAbsence(absenceId) {
    try {
      const response = await fetch(`${this.apiEndpoint}/absences/${absenceId}`, {
        method: 'DELETE',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      return ApiResponse.success({ deleted: true });
    } catch (error) {
      console.error('Error deleting absence:', error);
      return ApiResponse.error(error, 'Failed to delete absence');
    }
  }
}

/**
 * Google Sheets Config Repository
 */
export class GoogleSheetsConfigRepository {
  constructor(config) {
    this.spreadsheetId = config.spreadsheetId;
    this.apiEndpoint = config.apiEndpoint;
    this.apiKey = config.apiKey;
  }

  async getConfig() {
    try {
      const params = new URLSearchParams({
        spreadsheetId: this.spreadsheetId,
      });

      const response = await fetch(`${this.apiEndpoint}/config?${params}`, {
        method: 'GET',
        headers: this.apiKey ? { 'Authorization': `Bearer ${this.apiKey}` } : {},
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error fetching config:', error);
      return ApiResponse.error(error, 'Failed to fetch configuration');
    }
  }

  async updateConfig(updates) {
    try {
      const response = await fetch(`${this.apiEndpoint}/config`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          ...(this.apiKey && { 'Authorization': `Bearer ${this.apiKey}` }),
        },
        body: JSON.stringify({
          spreadsheetId: this.spreadsheetId,
          updates,
        }),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();
      return ApiResponse.success(data);
    } catch (error) {
      console.error('Error updating config:', error);
      return ApiResponse.error(error, 'Failed to update configuration');
    }
  }
}

/**
 * Local Storage Settings Repository
 */
export class LocalStorageSettingsRepository {
  constructor() {
    this.storageKey = 'timetracker_settings';
  }

  async getSettings() {
    try {
      const stored = localStorage.getItem(this.storageKey);
      const settings = stored ? JSON.parse(stored) : {};
      return ApiResponse.success(settings);
    } catch (error) {
      console.error('Error getting settings:', error);
      return ApiResponse.error(error, 'Failed to get user settings');
    }
  }

  async saveSettings(settings) {
    try {
      localStorage.setItem(this.storageKey, JSON.stringify(settings));
      return ApiResponse.success(settings);
    } catch (error) {
      console.error('Error saving settings:', error);
      return ApiResponse.error(error, 'Failed to save user settings');
    }
  }

  async updateSettings(updates) {
    try {
      const current = await this.getSettings();
      if (!current.success) {
        return current;
      }

      const updated = { ...current.data, ...updates };
      return await this.saveSettings(updated);
    } catch (error) {
      console.error('Error updating settings:', error);
      return ApiResponse.error(error, 'Failed to update user settings');
    }
  }
}