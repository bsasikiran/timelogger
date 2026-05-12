# Time Tracker - Data Architecture Options

## Overview
This document outlines architectural options for building a flexible, backend-agnostic data layer that can start with Google Sheets and scale to relational databases.

---

## 1. DATA LAYER ABSTRACTION PATTERNS

### Option A: Repository Pattern (Recommended for this use case)
**Approach**: Create interface-based repositories that abstract storage implementation

**Advantages**:
- Clean separation of concerns
- Easy to switch backends (Google Sheets → Firebase → PostgreSQL)
- Mock implementations for testing
- Minimal refactoring needed to switch backends

**Structure**:
```
src/
├── data/
│   ├── repositories/         # Abstract interfaces
│   │   ├── IEntryRepository.ts
│   │   ├── IAbsenceRepository.ts
│   │   └── IConfigRepository.ts
│   ├── implementations/       # Concrete implementations
│   │   ├── GoogleSheetsEntryRepo.ts
│   │   ├── FirebaseEntryRepo.ts
│   │   └── PostgresEntryRepo.ts
│   ├── models/               # Shared data models
│   │   ├── Entry.ts
│   │   ├── Absence.ts
│   │   └── User.ts
│   └── factory/              # Backend selector
│       └── RepositoryFactory.ts
```

### Option B: Service Layer Pattern
**Approach**: Services that handle business logic + data access abstraction

**Advantages**:
- Business logic separated from data access
- Easier to implement caching/validation
- Good for complex workflows

**Less suitable** for this use case due to added complexity.

### Option C: GraphQL Adapter Pattern
**Approach**: Use GraphQL as the abstraction layer over different backends

**Advantages**:
- Powerful querying
- Type-safe
- Standard API regardless of backend

**Disadvantages**:
- Overkill for current scope
- Adds complexity early

---

## 2. BACKEND STORAGE OPTIONS

### Phase 1: Google Sheets (Starting Point)
**Technologies**:
- Google Sheets API v4
- Service Account or OAuth 2.0
- Libraries: `google-auth-library-nodejs`, `googleapis`

**Spreadsheet Structure**:
```
Workbook: "TimeTracker"
├── Sheet: "entries"
│   └── Columns: id, date, project, activity, start, end, breakMin, notes
├── Sheet: "absences"
│   └── Columns: id, date, type, start_date, end_date, days, reason, status
├── Sheet: "config"
│   └── Columns: key, value
└── Sheet: "users"
    └── Columns: id, email, name, role
```

**Data Flow**:
```
Frontend (index.html) 
  → Repository Interface
    → Google Sheets Implementation
      → Google Sheets API
```

**Pros**:
- Simple to set up
- No server required
- Easy to audit/edit data manually
- Good for prototyping

**Cons**:
- Rate limits (300 requests/minute)
- Not real-time updates
- Limited querying capabilities
- Eventually needs migration

---

### Phase 2: Firebase (Intermediate - Optional)
**Technologies**:
- Firebase Realtime Database or Firestore
- Firebase Authentication
- Library: `firebase` or `firebase-admin`

**Advantages over Sheets**:
- Real-time updates
- Better querying (Firestore)
- Built-in authentication
- Serverless
- Can keep it free longer

**Disadvantages**:
- Vendor lock-in
- Different limits/pricing model
- Data structure less flexible

---

### Phase 3: Relational Database (Production)
**Technologies**:
- PostgreSQL, MySQL, or similar
- Your own server/hosting (or managed services)
- Libraries: `prisma`, `typeorm`, `sequelize`

**Data Model**:
```sql
-- Core Tables
entries
├── id (PK)
├── user_id (FK)
├── date
├── project_id (FK)
├── activity_id (FK)
├── start_time
├── end_time
├── break_minutes
├── net_minutes
└── notes

absences
├── id (PK)
├── user_id (FK)
├── type (vacation/sick/etc)
├── start_date
├── end_date
├── working_days
├── reason
├── approver_id (FK)
└── status (pending/approved/rejected)

-- Master Data Tables
projects
├── id (PK)
├── name
└── code

activities
├── id (PK)
├── name
└── code

users
├── id (PK)
├── email
├── name
├── role
└── active_since

-- Configuration
config
├── key (PK)
├── value
└── updated_at
```

**Advantages**:
- Scalable
- ACID transactions
- Complex queries
- Multiple user support
- Production-ready

**Disadvantages**:
- Requires backend infrastructure
- Migration complexity later
- More setup initially

---

## 3. STATE MANAGEMENT & LOCAL STORAGE

### Option A: LocalStorage + In-Memory Cache
**Approach**: Current app + periodic sync with backend

**Use Case**: Configuration, master data (projects, activities)

**Structure**:
```javascript
// Local state layer
class LocalDataStore {
  loadProjects() { return JSON.parse(localStorage.getItem('projects')); }
  saveProjects(data) { localStorage.setItem('projects', JSON.stringify(data)); }
  
  loadConfig() { return JSON.parse(localStorage.getItem('config')); }
  saveConfig(data) { localStorage.setItem('config', JSON.stringify(data)); }
}
```

**Data to store locally**:
- ✅ CONFIG: Target hours, holidays, settings
- ✅ MASTER DATA: Projects, activities, approvers (if not frequently changing)
- ❌ TRANSACTIONS: Entries, absences (must sync with backend)

**Sync Strategy**:
- Load from backend on app startup
- Cache in localStorage
- Periodic refresh (background task)
- Manual refresh button

---

### Option B: IndexedDB
**Approach**: Larger, more structured local database

**Advantages**:
- More storage (50MB+)
- Structured queries
- Good for offline-first apps

**Disadvantages**:
- More complex
- Probably overkill for this use case

---

## 4. CONFIGURATION MANAGEMENT

### Structure:
```javascript
// config.ts or config.json
export const DataConfig = {
  backend: 'google-sheets', // 'google-sheets' | 'firebase' | 'postgres'
  
  // Google Sheets specific
  googleSheets: {
    spreadsheetId: 'YOUR_SHEET_ID',
    apiKey: 'YOUR_API_KEY',
  },
  
  // Firebase specific
  firebase: {
    projectId: 'YOUR_PROJECT',
    apiKey: 'YOUR_API_KEY',
  },
  
  // PostgreSQL specific
  postgres: {
    host: 'localhost',
    port: 5432,
    database: 'timetracker',
  },
  
  // Sync settings
  syncInterval: 5 * 60 * 1000, // 5 minutes
  offlineMode: true,
  
  // Master data
  masterDataRefreshInterval: 24 * 60 * 60 * 1000, // 24 hours
};
```

---

## 5. RECOMMENDED APPROACH FOR YOUR PROJECT

### Phase 1: Current State + Google Sheets Backend
**Timeline**: Immediate

**What to build**:
1. **Repository Interface Layer** (abstraction)
2. **Google Sheets Implementation** (concrete)
3. **Config Module** (external settings)
4. **LocalStorage Sync** (master data + config)

**Architecture**:
```
┌─────────────────────────────────────┐
│     UI Layer (index.html)           │
│  (unchanged - state management)     │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│   Service/Business Logic Layer      │
│  (new: data operations)             │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│   Repository Interface (Abstraction)│
│  - EntryRepository                  │
│  - AbsenceRepository                │
│  - ConfigRepository                 │
└────────────┬────────────────────────┘
             │
┌────────────▼────────────────────────┐
│   Concrete Implementation Layer      │
│  - GoogleSheetsEntryRepo            │
│  - GoogleSheetsAbsenceRepo          │
│  - LocalStorageConfigRepo           │
└────────────┬────────────────────────┘
             │
    ┌────────┴────────┐
    │                 │
┌───▼──────┐  ┌──────▼──────┐
│Google    │  │LocalStorage  │
│Sheets API│  │/ IndexedDB   │
└──────────┘  └──────────────┘
```

**Benefits**:
- ✅ Start simple (Google Sheets)
- ✅ Future-proof (easily swap backend)
- ✅ Offline support (local caching)
- ✅ No server needed yet
- ✅ Minimal changes to current UI code

---

### Phase 2: Firebase (3-6 months)
**When**: As user base grows, need real-time features

**Changes**:
- Create `FirebaseEntryRepo` implementation
- Swap in factory: `backend: 'firebase'`
- Everything else stays the same

---

### Phase 3: PostgreSQL (6-12 months)
**When**: Production scale, multiple users, team features

**Changes**:
- Create backend service layer
- Create `PostgresEntryRepo` implementation
- Migrate data from Google Sheets/Firebase
- Everything else stays the same

---

## 6. IMPLEMENTATION STRATEGY

### Step 1: Define Data Models
```typescript
// models/Entry.ts
export interface Entry {
  id: string;
  date: string; // YYYY-MM-DD
  project: string;
  activity: string;
  startTime: string; // HH:MM
  endTime: string;
  breakMinutes: number;
  netMinutes: number;
  notes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface Absence {
  id: string;
  date: string; // YYYY-MM-DD
  type: 'vacation' | 'sick' | 'special' | 'business' | 'flexiday' | 'unpaid';
  startDate: string;
  endDate: string;
  workingDays: number;
  reason?: string;
  status: 'pending' | 'approved' | 'rejected';
  createdAt: string;
  updatedAt: string;
}

export interface Config {
  dailyTarget: number; // minutes
  weeklyTarget: number;
  projects: { id: string; name: string }[];
  activities: { id: string; name: string }[];
  holidays: { date: string; name?: string; details?: string }[];
  approvers: { id: string; name: string }[];
}
```

### Step 2: Create Repository Interfaces
```typescript
// repositories/IEntryRepository.ts
export interface IEntryRepository {
  getAll(userId: string, startDate?: string): Promise<Entry[]>;
  getByDate(userId: string, date: string): Promise<Entry[]>;
  create(userId: string, entry: Omit<Entry, 'id' | 'createdAt' | 'updatedAt'>): Promise<Entry>;
  update(userId: string, id: string, entry: Partial<Entry>): Promise<Entry>;
  delete(userId: string, id: string): Promise<void>;
}

export interface IAbsenceRepository {
  getAll(userId: string): Promise<Absence[]>;
  create(userId: string, absence: Omit<Absence, 'id' | 'createdAt' | 'updatedAt'>): Promise<Absence>;
  update(userId: string, id: string, absence: Partial<Absence>): Promise<Absence>;
  delete(userId: string, id: string): Promise<void>;
}

export interface IConfigRepository {
  getConfig(): Promise<Config>;
  setConfig(config: Partial<Config>): Promise<void>;
}
```

### Step 3: Create Factory
```typescript
// factory/RepositoryFactory.ts
export class RepositoryFactory {
  static createEntryRepository(): IEntryRepository {
    const backend = CONFIG.backend; // from config
    
    switch(backend) {
      case 'google-sheets':
        return new GoogleSheetsEntryRepo();
      case 'firebase':
        return new FirebaseEntryRepo();
      case 'postgres':
        return new PostgresEntryRepo();
      default:
        throw new Error(`Unknown backend: ${backend}`);
    }
  }
  
  // ... similar for other repositories
}
```

---

## 7. QUICK COMPARISON TABLE

| Aspect | Google Sheets | Firebase | PostgreSQL |
|--------|---------------|----------|------------|
| Setup Time | 30 min | 2-4 hours | 1-2 days |
| Cost | Free | Free (growing) | Free-$$$ |
| Real-time | No | Yes | Requires WebSocket |
| Query Power | Limited | Good (Firestore) | Excellent |
| Scaling | Stays simple | Good | Excellent |
| Multi-user | Manual | Built-in | Built-in |
| Data Privacy | Google-managed | Google-managed | Your control |
| Offline | Hard | Good | Requires caching |
| Migration Path | Easy to Firebase | Easy to SQL | One-way (complex) |
| Best For | Prototyping | Startup scale | Production |

---

## 8. NEXT STEPS

1. **Decision**: Which backend to start with?
   - Google Sheets (simplest, current suggestion)
   - Firebase (better features, still simple)
   - PostgreSQL (complex but production-ready)

2. **Define Models**: Confirm your data structures

3. **Implement Repositories**: Build abstraction layer

4. **Integrate**: Connect UI to repositories

5. **Test**: Ensure all CRUD operations work

---

## Questions to Consider

- [ ] Do you need real-time collaboration? (Firebase/PostgreSQL)
- [ ] How many concurrent users initially? (<10 = Sheets, <100 = Firebase, >100 = PostgreSQL)
- [ ] Do you need offline capability? (LocalStorage important)
- [ ] Can data wait 5-10 minutes to sync? (Google Sheets OK)
- [ ] Do you want to host your own backend? (PostgreSQL yes, Firebase/Sheets no)
- [ ] How sensitive is the data? (Own server = full control)
