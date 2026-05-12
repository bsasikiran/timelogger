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

// Helper function to generate ID
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
}

// Helper function to parse row data
function parseEntryRow(row) {
  return {
    id: row.ID,
    userId: row.UserID || undefined,
    date: row.Date,
    project: row.Project,
    activity: row.Activity,
    startTime: row.StartTime,
    endTime: row.EndTime,
    breakMinutes: parseInt(row.BreakMinutes) || 0,
    netMinutes: parseInt(row.NetMinutes) || 0,
    notes: row.Notes || undefined,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt,
  };
}

// Helper function to create row data
function createEntryRow(entry) {
  return {
    ID: entry.id,
    UserID: entry.userId || '',
    Date: entry.date,
    Project: entry.project,
    Activity: entry.activity,
    StartTime: entry.startTime,
    EndTime: entry.endTime,
    BreakMinutes: entry.breakMinutes,
    NetMinutes: entry.netMinutes,
    Notes: entry.notes || '',
    CreatedAt: entry.createdAt || new Date().toISOString(),
    UpdatedAt: entry.updatedAt || new Date().toISOString(),
  };
}

exports.handler = async (event, context) => {
  // Set CORS headers
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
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

    const path = event.path.replace('/.netlify/functions/entries', '');
    const method = event.httpMethod;

    // GET /entries - Get all entries
    if (method === 'GET' && path === '') {
      const sheet = getSheet('Entries');
      if (!sheet) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Entries sheet not found' }),
        };
      }

      await sheet.loadCells();
      const rows = await sheet.getRows();

      // Parse query parameters
      const { startDate, endDate } = event.queryStringParameters || {};

      let entries = rows.map(parseEntryRow);

      // Filter by date range if provided
      if (startDate || endDate) {
        entries = entries.filter(entry => {
          if (startDate && entry.date < startDate) return false;
          if (endDate && entry.date > endDate) return false;
          return true;
        });
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ entries }),
      };
    }

    // GET /entries/:id - Get single entry
    if (method === 'GET' && path.startsWith('/')) {
      const id = path.substring(1);
      const sheet = getSheet('Entries');
      const rows = await sheet.getRows();
      const entry = rows.find(row => row.ID === id);

      if (!entry) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Entry not found' }),
        };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ entry: parseEntryRow(entry) }),
      };
    }

    // POST /entries - Create new entry
    if (method === 'POST' && path === '') {
      const data = JSON.parse(event.body);
      const sheet = getSheet('Entries');

      const newEntry = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await sheet.addRow(createEntryRow(newEntry));

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ entry: newEntry }),
      };
    }

    // PUT /entries/:id - Update entry
    if (method === 'PUT' && path.startsWith('/')) {
      const id = path.substring(1);
      const updates = JSON.parse(event.body);
      const sheet = getSheet('Entries');
      const rows = await sheet.getRows();
      const rowIndex = rows.findIndex(row => row.ID === id);

      if (rowIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Entry not found' }),
        };
      }

      const existingEntry = parseEntryRow(rows[rowIndex]);
      const updatedEntry = {
        ...existingEntry,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Update the row
      Object.assign(rows[rowIndex], createEntryRow(updatedEntry));
      await rows[rowIndex].save();

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ entry: updatedEntry }),
      };
    }

    // DELETE /entries/:id - Delete entry
    if (method === 'DELETE' && path.startsWith('/')) {
      const id = path.substring(1);
      const sheet = getSheet('Entries');
      const rows = await sheet.getRows();
      const rowIndex = rows.findIndex(row => row.ID === id);

      if (rowIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Entry not found' }),
        };
      }

      await rows[rowIndex].delete();

      return {
        statusCode: 204,
        headers,
        body: '',
      };
    }

    // POST /entries/bulk - Bulk create
    if (method === 'POST' && path === '/bulk') {
      const { entries } = JSON.parse(event.body);
      const sheet = getSheet('Entries');

      const newEntries = entries.map(entry => ({
        ...entry,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      }));

      // Add all rows at once
      const rowsToAdd = newEntries.map(createEntryRow);
      await sheet.addRows(rowsToAdd);

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ entries: newEntries }),
      };
    }

    // DELETE /entries/bulk - Bulk delete
    if (method === 'DELETE' && path === '/bulk') {
      const { ids } = JSON.parse(event.body);
      const sheet = getSheet('Entries');
      const rows = await sheet.getRows();

      const rowsToDelete = rows.filter(row => ids.includes(row.ID));
      await Promise.all(rowsToDelete.map(row => row.delete()));

      return {
        statusCode: 204,
        headers,
        body: '',
      };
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