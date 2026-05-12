const { GoogleSpreadsheet } = require('google-spreadsheet');

// Initialize the Google Sheets document
const doc = new GoogleSpreadsheet(process.env.GOOGLE_SHEET_ID);

// Authenticate with service account
async function authenticate() {
  await doc.useServiceAccountAuth({
    client_email: process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL,
    private_key: process.env.GOOGLE_PRIVATE_KEY.replace(/\\n/g, '\n'),
  });
  await doc.loadInfo();
}

// Helper function to get sheet by name
function getSheet(sheetName) {
  return doc.sheetsByTitle[sheetName];
}

// Default configuration
const DEFAULT_CONFIG = {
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
  flexBalanceMinutes: 0,
};

exports.handler = async (event, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, PATCH, OPTIONS',
    'Content-Type': 'application/json',
  };

  // Handle preflight requests
  if (event.httpMethod === 'OPTIONS') {
    return {
      statusCode: 200,
      headers,
      body: '',
    };
  }

  try {
    await authenticate();

    const method = event.httpMethod;

    // GET /config - Get configuration
    if (method === 'GET') {
      const sheet = getSheet('Config');
      if (!sheet) {
        // Return defaults if sheet doesn't exist
        return {
          statusCode: 200,
          headers,
          body: JSON.stringify({ config: DEFAULT_CONFIG }),
        };
      }

      const rows = await sheet.getRows();

      // Parse configuration from sheet
      const config = { ...DEFAULT_CONFIG };

      // Look for specific config rows
      const dailyTargetRow = rows.find(row => row.Key === 'dailyTargetMinutes');
      if (dailyTargetRow) config.dailyTargetMinutes = parseInt(dailyTargetRow.Value);

      const weeklyTargetRow = rows.find(row => row.Key === 'weeklyTargetMinutes');
      if (weeklyTargetRow) config.weeklyTargetMinutes = parseInt(weeklyTargetRow.Value);

      const flexBalanceRow = rows.find(row => row.Key === 'flexBalanceMinutes');
      if (flexBalanceRow) config.flexBalanceMinutes = parseInt(flexBalanceRow.Value);

      // Parse master data from separate sheets
      const projectsSheet = getSheet('Projects');
      if (projectsSheet) {
        const projectRows = await projectsSheet.getRows();
        config.projects = projectRows.map(row => ({
          id: row.ID,
          name: row.Name,
          code: row.Code || '',
          active: row.Active !== 'false',
        }));
      }

      const activitiesSheet = getSheet('Activities');
      if (activitiesSheet) {
        const activityRows = await activitiesSheet.getRows();
        config.activities = activityRows.map(row => ({
          id: row.ID,
          name: row.Name,
          code: row.Code || '',
          active: row.Active !== 'false',
        }));
      }

      const approversSheet = getSheet('Approvers');
      if (approversSheet) {
        const approverRows = await approversSheet.getRows();
        config.approvers = approverRows.map(row => ({
          id: row.ID,
          name: row.Name,
          code: row.Code || '',
          active: row.Active !== 'false',
        }));
      }

      const holidaysSheet = getSheet('Holidays');
      if (holidaysSheet) {
        const holidayRows = await holidaysSheet.getRows();
        config.holidays = holidayRows.map(row => ({
          date: row.Date,
          name: row.Name || row.Label || undefined,
          details: row.Details || undefined,
        }));
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ config }),
      };
    }

    // PATCH /config - Update configuration
    if (method === 'PATCH') {
      const updates = JSON.parse(event.body);
      const sheet = getSheet('Config');

      // Update basic config values
      if (updates.dailyTargetMinutes !== undefined) {
        await updateOrCreateConfigRow(sheet, 'dailyTargetMinutes', updates.dailyTargetMinutes.toString());
      }
      if (updates.weeklyTargetMinutes !== undefined) {
        await updateOrCreateConfigRow(sheet, 'weeklyTargetMinutes', updates.weeklyTargetMinutes.toString());
      }
      if (updates.flexBalanceMinutes !== undefined) {
        await updateOrCreateConfigRow(sheet, 'flexBalanceMinutes', updates.flexBalanceMinutes.toString());
      }

      // Update master data
      if (updates.projects) {
        const projectsSheet = getSheet('Projects');
        await updateMasterDataSheet(projectsSheet, updates.projects, ['ID', 'Name', 'Code', 'Active']);
      }

      if (updates.activities) {
        const activitiesSheet = getSheet('Activities');
        await updateMasterDataSheet(activitiesSheet, updates.activities, ['ID', 'Name', 'Code', 'Active']);
      }

      if (updates.approvers) {
        const approversSheet = getSheet('Approvers');
        await updateMasterDataSheet(approversSheet, updates.approvers, ['ID', 'Name', 'Code', 'Active']);
      }

      if (updates.holidays) {
        const holidaysSheet = getSheet('Holidays');
        await updateHolidaysSheet(holidaysSheet, updates.holidays);
      }

      // Return updated config
      return this.handler({ httpMethod: 'GET', path: event.path }, context);
    }

    return {
      statusCode: 404,
      headers,
      body: JSON.stringify({ error: 'Endpoint not found' }),
    };

  } catch (error) {
    console.error('Error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({ error: 'Internal server error' }),
    };
  }
};

// Helper function to update or create a config row
async function updateOrCreateConfigRow(sheet, key, value) {
  const rows = await sheet.getRows();
  const existingRow = rows.find(row => row.Key === key);

  if (existingRow) {
    existingRow.Value = value;
    await existingRow.save();
  } else {
    await sheet.addRow({ Key: key, Value: value });
  }
}

// Helper function to update master data sheets
async function updateMasterDataSheet(sheet, items, columns) {
  // Clear existing rows
  const existingRows = await sheet.getRows();
  await Promise.all(existingRows.map(row => row.delete()));

  // Add new rows
  const rowsToAdd = items.map(item => {
    const row = {};
    columns.forEach(col => {
      if (col === 'Active') {
        row[col] = item.active !== false ? 'true' : 'false';
      } else {
        row[col] = item[col.toLowerCase()] || '';
      }
    });
    return row;
  });

  if (rowsToAdd.length > 0) {
    await sheet.addRows(rowsToAdd);
  }
}

// Helper function to update holidays
async function updateHolidaysSheet(sheet, holidays) {
  // Clear existing rows
  const existingRows = await sheet.getRows();
  await Promise.all(existingRows.map(row => row.delete()));

  // Add new holiday rows
  const rowsToAdd = holidays.map(item => {
    if (typeof item === 'string') {
      return { Date: item };
    }
    return {
      Date: item.date,
      Name: item.name || '',
      Details: item.details || '',
    };
  });
  if (rowsToAdd.length > 0) {
    await sheet.addRows(rowsToAdd);
  }
}