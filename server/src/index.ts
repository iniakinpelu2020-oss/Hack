import express from 'express';
import cors from 'cors';
import db from './db';

const app = express();
const PORT = 3000;

app.use(cors());
app.use(express.json());

// Serve static files from client folder
app.use(express.static('../client'));

// --- API Routes ---

// 1. Get all profiles from SQL database
app.get('/api/profiles', (req, res) => {
  const stmt = db.prepare('SELECT * FROM profiles ORDER BY created_at DESC');
  const profiles = stmt.all();
  res.json(profiles);
});

// 2. Simulate OSINT and save to SQL
app.post('/api/osint', (req, res) => {
  const { username } = req.body;

  if (!username) {
    return res.status(400).json({ error: 'Username is required' });
  }

  // Simulate fetching data (in real life, you'd scrape APIs here)
  const mockData = {
    username: username,
    email: `${username}@example.com`,
    platform: 'Twitter',
    last_seen: new Date().toISOString()
  };

  // Insert into SQL database
  const insertStmt = db.prepare(`
    INSERT OR REPLACE INTO profiles (username, email, platform, last_seen)
    VALUES (?, ?, ?, ?)
  `);

  insertStmt.run(mockData.username, mockData.email, mockData.platform, mockData.last_seen);

  // Return the saved data
  res.json(mockData);
});

// 3. Get a specific profile by username
app.get('/api/profile/:username', (req, res) => {
  const { username } = req.params;
  const stmt = db.prepare('SELECT * FROM profiles WHERE username = ?');
  const profile = stmt.get(username);

  if (!profile) {
    return res.status(404).json({ error: 'Profile not found' });
  }

  res.json(profile);
});

// Start server
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
