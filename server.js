const express = require('express');
const cors = require('cors');
const path = require('path');
const fs = require('fs');

const app = express();
const PORT = process.env.PORT || 3000;
const DB_FILE = path.join(__dirname, 'survey-data.json');

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname)));

// Simple JSON file database
function readDB() {
  if (!fs.existsSync(DB_FILE)) {
    fs.writeFileSync(DB_FILE, JSON.stringify({ responses: [] }, null, 2));
  }
  return JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
}

function writeDB(data) {
  fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2));
}

// POST /api/responses - Store a new survey response
app.post('/api/responses', (req, res) => {
  try {
    const { role, answers } = req.body;

    if (!role || !answers) {
      return res.status(400).json({ error: 'Missing required fields: role, answers' });
    }

    if (!['teacher', 'parent', 'student'].includes(role)) {
      return res.status(400).json({ error: 'Invalid role. Must be teacher, parent, or student.' });
    }

    const ip = req.headers['x-forwarded-for'] || req.socket.remoteAddress || '';
    const db = readDB();

    const entry = {
      id: db.responses.length + 1,
      role,
      answers,
      submitted_at: new Date().toISOString(),
      ip_address: ip
    };

    db.responses.push(entry);
    writeDB(db);

    res.status(201).json({ success: true, id: entry.id });
  } catch (err) {
    console.error('Error saving response:', err);
    res.status(500).json({ error: 'Failed to save response' });
  }
});

// GET /api/responses - Return all responses
app.get('/api/responses', (req, res) => {
  try {
    const db = readDB();
    const sorted = db.responses.sort((a, b) => new Date(b.submitted_at) - new Date(a.submitted_at));
    res.json(sorted);
  } catch (err) {
    console.error('Error fetching responses:', err);
    res.status(500).json({ error: 'Failed to fetch responses' });
  }
});

// GET /api/responses/stats - Return counts
app.get('/api/responses/stats', (req, res) => {
  try {
    const db = readDB();
    const byRole = {};
    db.responses.forEach(r => {
      byRole[r.role] = (byRole[r.role] || 0) + 1;
    });
    res.json({ total: db.responses.length, byRole });
  } catch (err) {
    console.error('Error fetching stats:', err);
    res.status(500).json({ error: 'Failed to fetch stats' });
  }
});

// GET /api/responses/export - Export as CSV
app.get('/api/responses/export', (req, res) => {
  try {
    const db = readDB();
    const rows = db.responses;

    // Collect all unique answer keys
    const allKeys = new Set();
    rows.forEach(row => {
      Object.keys(row.answers).forEach(k => allKeys.add(k));
    });
    const sortedKeys = Array.from(allKeys).sort();

    // Build CSV
    const headers = ['id', 'role', ...sortedKeys, 'submitted_at', 'ip_address'];
    const csvLines = [headers.join(',')];

    rows.forEach(row => {
      const values = [
        row.id,
        row.role,
        ...sortedKeys.map(k => {
          const val = row.answers[k];
          if (val === undefined || val === null) return '';
          const str = Array.isArray(val) ? val.join(';') : String(val);
          if (str.includes(',') || str.includes('"') || str.includes('\n')) {
            return '"' + str.replace(/"/g, '""') + '"';
          }
          return str;
        }),
        row.submitted_at,
        row.ip_address || ''
      ];
      csvLines.push(values.join(','));
    });

    res.setHeader('Content-Type', 'text/csv');
    res.setHeader('Content-Disposition', 'attachment; filename=cbe-survey-responses.csv');
    res.send(csvLines.join('\n'));
  } catch (err) {
    console.error('Error exporting CSV:', err);
    res.status(500).json({ error: 'Failed to export CSV' });
  }
});

// GET /admin - Serve admin dashboard
app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'admin.html'));
});

// Start server
app.listen(PORT, () => {
  console.log(`CBE Survey server running at http://localhost:${PORT}`);
  console.log(`Admin dashboard: http://localhost:${PORT}/admin`);
});
