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
function parseAbsenceRow(row) {
  return {
    id: row.ID,
    userId: row.UserID || undefined,
    type: row.Type,
    startDate: row.StartDate,
    endDate: row.EndDate,
    workingDays: parseFloat(row.WorkingDays) || 0,
    reason: row.Reason || undefined,
    approver: row.Approver || undefined,
    status: row.Status,
    createdAt: row.CreatedAt,
    updatedAt: row.UpdatedAt,
  };
}

// Helper function to create row data
function createAbsenceRow(absence) {
  return {
    ID: absence.id,
    UserID: absence.userId || '',
    Type: absence.type,
    StartDate: absence.startDate,
    EndDate: absence.endDate,
    WorkingDays: absence.workingDays,
    Reason: absence.reason || '',
    Approver: absence.approver || '',
    Status: absence.status,
    CreatedAt: absence.createdAt || new Date().toISOString(),
    UpdatedAt: absence.updatedAt || new Date().toISOString(),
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

    const path = event.path.replace('/.netlify/functions/absences', '');
    const method = event.httpMethod;

    // GET /absences - Get all absences
    if (method === 'GET' && path === '') {
      const sheet = getSheet('Absences');
      if (!sheet) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Absences sheet not found' }),
        };
      }

      const rows = await sheet.getRows();
      const absences = rows.map(parseAbsenceRow);

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ absences }),
      };
    }

    // GET /absences/:id - Get single absence
    if (method === 'GET' && path.startsWith('/')) {
      const id = path.substring(1);
      const sheet = getSheet('Absences');
      const rows = await sheet.getRows();
      const absence = rows.find(row => row.ID === id);

      if (!absence) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Absence not found' }),
        };
      }

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ absence: parseAbsenceRow(absence) }),
      };
    }

    // POST /absences - Create new absence
    if (method === 'POST' && path === '') {
      const data = JSON.parse(event.body);
      const sheet = getSheet('Absences');

      const newAbsence = {
        ...data,
        id: generateId(),
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      await sheet.addRow(createAbsenceRow(newAbsence));

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({ absence: newAbsence }),
      };
    }

    // PUT /absences/:id - Update absence
    if (method === 'PUT' && path.startsWith('/')) {
      const id = path.substring(1);
      const updates = JSON.parse(event.body);
      const sheet = getSheet('Absences');
      const rows = await sheet.getRows();
      const rowIndex = rows.findIndex(row => row.ID === id);

      if (rowIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Absence not found' }),
        };
      }

      const existingAbsence = parseAbsenceRow(rows[rowIndex]);
      const updatedAbsence = {
        ...existingAbsence,
        ...updates,
        updatedAt: new Date().toISOString(),
      };

      // Update the row
      Object.assign(rows[rowIndex], createAbsenceRow(updatedAbsence));
      await rows[rowIndex].save();

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({ absence: updatedAbsence }),
      };
    }

    // DELETE /absences/:id - Delete absence
    if (method === 'DELETE' && path.startsWith('/')) {
      const id = path.substring(1);
      const sheet = getSheet('Absences');
      const rows = await sheet.getRows();
      const rowIndex = rows.findIndex(row => row.ID === id);

      if (rowIndex === -1) {
        return {
          statusCode: 404,
          headers,
          body: JSON.stringify({ error: 'Absence not found' }),
        };
      }

      await rows[rowIndex].delete();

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