import Database from 'better-sqlite3';
import path from 'path';

// Path to the SQLite database file
const dbPath = path.join(__dirname, '../../hackhub.db');

// Initialize the database
const db = new Database(dbPath);

// Enable WAL mode for better performance
db.pragma('journal_mode = WAL');

// Load schema if table doesn't exist
const createTableSql = `
  CREATE TABLE IF NOT EXISTS profiles (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    username TEXT UNIQUE NOT NULL,
    email TEXT,
    platform TEXT,
    last_seen DATETIME DEFAULT CURRENT_TIMESTAMP,
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

db.exec(createTableSql);

export default db;
