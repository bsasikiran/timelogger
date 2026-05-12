/**
 * Usage Examples - How to integrate repositories with the UI
 * These examples show how to refactor the current code to use the data layer
 */

// ============================================
// BEFORE: Current approach (mixed concerns)
// ============================================

// In index.html script:
const state = {
  entries: [], // Data mixed with UI state
};

function handleSave() {
  const entry = {
    // ... form data ...
  };
  state.entries.push(entry); // Directly mutating state
  renderEntriesPanel();
}

// PROBLEMS:
// ❌ Can't switch backends without rewriting code
// ❌ Hard to test
// ❌ No separation of concerns
// ❌ Data layer tightly coupled with UI

// ============================================
// AFTER: Using data layer (clean separation)
// ============================================

import { dataService } from './data/config';
import type { Entry } from './data/models';

// State now only holds UI-specific data
const state = {
  selectedDate: null,
  editingId: null,
  // Data is loaded from repositories on-demand
};

// All data operations go through repositories
async function handleSave() {
  const entry = getFormData(); // Get data from form
  
  try {
    // Write to data layer
    if (state.editingId) {
      await dataService.entries.update(state.editingId, entry);
    } else {
      await dataService.entries.create(entry);
    }
    
    // Refresh UI from data layer
    await renderEntriesPanel();
    showToast('Entry saved');
  } catch (error) {
    showToast('Failed to save entry', 'error');
  }
}

async function renderEntriesPanel() {
  // Load data from repository
  const entries = await dataService.entries.getByDate(state.selectedDate);
  
  // Render HTML
  const html = entries.map(e => `
    <div class="entry-row" data-id="${e.id}">
      <div class="entry-project">${e.project}</div>
      <!-- ... -->
    </div>
  `).join('');
  
  document.getElementById('entriesList').innerHTML = html;
}

async function loadEntryToForm(id: string) {
  // Load from repository
  const entry = await dataService.entries.getById(id);
  if (!entry) return;
  
  // Populate form
  document.getElementById('project').value = entry.project;
  document.getElementById('activity').value = entry.activity;
  // ... etc
  
  state.editingId = entry.id;
}

async function deleteEntry(id: string) {
  if (!confirm('Delete this entry?')) return;
  
  try {
    // Delete via repository
    await dataService.entries.delete(id);
    
    // Refresh UI
    await renderEntriesPanel();
    showToast('Entry deleted');
  } catch (error) {
    showToast('Failed to delete entry', 'error');
  }
}

// ============================================
// CHANGING BACKENDS (The Power of Abstraction)
// ============================================

// Current: Google Sheets
// config.ts:
export const DataConfig = {
  backend: 'google-sheets',
  googleSheets: {
    spreadsheetId: 'YOUR_ID',
    apiEndpoint: 'http://localhost:3000/api',
  },
};

// In 6 months: Switch to Firebase
// config.ts:
export const DataConfig = {
  backend: 'firebase', // ← Change this ONE line
  firebase: {
    projectId: 'your-project',
    // ... other config
  },
};

// ✨ ALL UI CODE STAYS EXACTLY THE SAME ✨
// No changes needed in index.html
// No changes needed in component logic
// Just swap the backend!

// ============================================
// SYNCING DATA (Automatic background sync)
// ============================================

async function initializeApp() {
  // Initialize data service (loads config, starts sync)
  await dataService.initialize();
  
  // Sync will now happen automatically
  // (default: every 5 minutes)
  
  // Manual sync if needed:
  // await dataService.sync.syncAll();
  
  // Load initial data
  await renderWeekStrip();
  await renderEntriesPanel();
}

// ============================================
// OFFLINE SUPPORT (Local caching)
// ============================================

async function handleSaveOffline(entry: Entry) {
  try {
    // Try to save to backend first
    await dataService.entries.create(entry);
    // If successful, mark as synced
    await dataService.offline.clearCache('pending-entries');
  } catch (error) {
    // Save locally if offline
    if (isOffline()) {
      // Queue for later sync
      await dataService.offline.queueChange('create', entry);
      showToast('Saved locally. Will sync when online.');
    } else {
      throw error;
    }
  }
}

function isOffline() {
  return !navigator.onLine;
}

// When coming back online
window.addEventListener('online', async () => {
  console.log('Connection restored');
  // Sync all pending changes
  const result = await dataService.sync.syncAll();
  if (result.success) {
    showToast('All changes synced');
  }
});

// ============================================
// CONFIGURATION & MASTER DATA
// ============================================

async function loadProjects() {
  try {
    const config = await dataService.config.getConfig();
    const projects = config.projects;
    
    // Populate select dropdown
    const select = document.getElementById('project');
    select.innerHTML = projects.map(p => 
      `<option value="${p.id}">${p.name}</option>`
    ).join('');
  } catch (error) {
    console.error('Failed to load projects:', error);
    // Fall back to defaults
    useDefaultProjects();
  }
}

async function updateUserSettings(settings: Partial<AppSettings>) {
  await dataService.settings.updateSettings(settings);
  console.log('Settings saved');
}

// ============================================
// ACTIVITY LOGGING (Audit trail)
// ============================================

async function handleSave() {
  const entry = getFormData();
  
  try {
    if (state.editingId) {
      await dataService.entries.update(state.editingId, entry);
      addActivityLog(`Updated ${entry.project} entry`, 'edit', '✏️');
    } else {
      await dataService.entries.create(entry);
      addActivityLog(`Added ${entry.project} entry`, 'entry', '⏱️');
    }
    
    await renderEntriesPanel();
  } catch (error) {
    addActivityLog(`Failed to save: ${error.message}`, 'error', '⚠️');
  }
}

// ============================================
// TESTING (Why abstraction matters)
// ============================================

// Mock implementation for testing
class MockEntryRepository implements IEntryRepository {
  private entries: Entry[] = [];

  async create(entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry> {
    const newEntry = {
      ...entry,
      id: Math.random().toString(),
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.entries.push(newEntry);
    return newEntry;
  }

  async getByDate(date: string): Promise<Entry[]> {
    return this.entries.filter(e => e.date === date);
  }

  // ... implement other methods
  async getAll(): Promise<Entry[]> { return this.entries; }
  async getById(id: string): Promise<Entry | null> { return null; }
  async update(id: string, entry: Partial<Entry>): Promise<Entry> { throw new Error(); }
  async delete(id: string): Promise<void> {}
  async bulkCreate(entries: any[]): Promise<Entry[]> { return []; }
  async bulkDelete(ids: string[]): Promise<void> {}
  async getLastSyncTime(): Promise<string | null> { return null; }
  async setLastSyncTime(time: string): Promise<void> {}
}

// In test file:
describe('Entry Management', () => {
  let repo: IEntryRepository;

  beforeEach(() => {
    repo = new MockEntryRepository(); // Swap in mock
  });

  it('should create entries', async () => {
    const entry = await repo.create({
      date: '2026-05-11',
      project: 'Test Project',
      activity: 'Testing',
      startTime: '09:00',
      endTime: '10:00',
      breakMinutes: 0,
      netMinutes: 60,
    });

    expect(entry.id).toBeDefined();
    expect(entry.project).toBe('Test Project');
  });
});

// ============================================
// HEALTH CHECK (Monitoring)
// ============================================

async function checkSystemHealth() {
  const health = await dataService.healthCheck();
  
  if (health.healthy) {
    console.log('✅ All systems operational');
  } else {
    console.error('⚠️ Issues detected:', health.errors);
    showToast('System issues detected', 'error');
  }
}

// ============================================
// MIGRATION SCENARIO (Why this matters)
// ============================================

/*
SCENARIO: Start with Google Sheets, migrate to PostgreSQL after 6 months

CURRENT (Month 1):
├─ Backend: Google Sheets API
├─ Implementation: GoogleSheetsEntryRepository
├─ No server needed
└─ config.ts: backend: 'google-sheets'

MONTH 6: DECISION TIME
├─ User count: 5-10 people
├─ Need: Better querying, user permissions, real-time
└─ Solution: PostgreSQL + Node.js backend

MIGRATION PLAN:
1. Create PostgresEntryRepository (implements same interface)
2. Build Node.js backend service
3. Migrate data from Google Sheets → PostgreSQL
4. Change config.ts: backend: 'postgres'
5. Done! No UI code changes needed

RESULT: ✨ Seamless migration with zero frontend refactoring ✨
*/
