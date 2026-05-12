/**
 * Data Models - Shared across all implementations
 * These are the contracts that data MUST conform to
 */

export interface Entry {
  id: string;
  userId?: string;
  date: string; // YYYY-MM-DD
  project: string;
  activity: string;
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  breakMinutes: number;
  netMinutes: number;
  notes?: string;
  createdAt?: string; // ISO timestamp
  updatedAt?: string; // ISO timestamp
}

export interface Absence {
  id: string;
  userId?: string;
  type: 'vacation' | 'sick' | 'special' | 'business' | 'flexiday' | 'unpaid';
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  workingDays: number;
  reason?: string;
  approver?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt?: string;
  updatedAt?: string;
}

export interface Holiday {
  date: string; // YYYY-MM-DD
  name?: string;
  details?: string;
}

export interface Config {
  dailyTargetMinutes: number;
  weeklyTargetMinutes: number;
  projects: MasterItem[];
  activities: MasterItem[];
  holidays: Holiday[];
  approvers: MasterItem[];
  flexBalanceMinutes?: number;
}

export interface MasterItem {
  id: string;
  name: string;
  code?: string;
  active?: boolean;
}

export interface AppSettings {
  theme?: 'dark' | 'light';
  language?: string;
  defaultApprover?: string;
  timezone?: string;
  requireRestComment?: boolean;
  [key: string]: any;
}

export interface SyncMetadata {
  lastSyncTime: string; // ISO timestamp
  syncStatus: 'synced' | 'pending' | 'error';
  lastError?: string;
  changeCount: number;
}
