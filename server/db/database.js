// server/db/database.js
// Uses Node's built-in SQLite (node:sqlite) — no native compilation required.
// All queries elsewhere in the app go through prepared statements defined here,
// so no route ever concatenates user input into SQL (prevents SQL injection).

const path = require('path');
const fs = require('fs');
const { DatabaseSync } = require('node:sqlite');

const DATA_DIR = path.join(__dirname, '..', '..', 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

const DB_PATH = path.join(DATA_DIR, 'amanah.db');
const db = new DatabaseSync(DB_PATH);

// Sensible safety pragmas
db.exec('PRAGMA journal_mode = WAL;');
db.exec('PRAGMA foreign_keys = ON;');

db.exec(`
  CREATE TABLE IF NOT EXISTS enquiries (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    full_name     TEXT NOT NULL,
    company       TEXT,
    email         TEXT NOT NULL,
    phone         TEXT,
    project_type  TEXT,
    message       TEXT NOT NULL,
    ip_hash       TEXT,
    user_agent    TEXT,
    status        TEXT NOT NULL DEFAULT 'new' CHECK(status IN ('new','reviewed','archived')),
    created_at    TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS admins (
    id             INTEGER PRIMARY KEY AUTOINCREMENT,
    username       TEXT NOT NULL UNIQUE,
    password_hash  TEXT NOT NULL,
    created_at     TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

db.exec(`
  CREATE TABLE IF NOT EXISTS login_attempts (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    ip_hash      TEXT NOT NULL,
    username     TEXT,
    success      INTEGER NOT NULL,
    created_at   TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

db.exec(`CREATE INDEX IF NOT EXISTS idx_enquiries_created ON enquiries(created_at);`);
db.exec(`CREATE INDEX IF NOT EXISTS idx_login_attempts_ip_time ON login_attempts(ip_hash, created_at);`);

// ---------- Prepared statements (parameterized -> SQL-injection safe) ----------

const statements = {
  insertEnquiry: db.prepare(`
    INSERT INTO enquiries (full_name, company, email, phone, project_type, message, ip_hash, user_agent)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
  `),

  listEnquiries: db.prepare(`
    SELECT id, full_name, company, email, phone, project_type, message, status, created_at
    FROM enquiries
    ORDER BY created_at DESC
    LIMIT ? OFFSET ?
  `),

  countEnquiries: db.prepare(`SELECT COUNT(*) AS count FROM enquiries`),

  updateEnquiryStatus: db.prepare(`UPDATE enquiries SET status = ? WHERE id = ?`),

  getAdminByUsername: db.prepare(`SELECT * FROM admins WHERE username = ?`),

  insertAdmin: db.prepare(`INSERT INTO admins (username, password_hash) VALUES (?, ?)`),

  insertLoginAttempt: db.prepare(`
    INSERT INTO login_attempts (ip_hash, username, success) VALUES (?, ?, ?)
  `),

  recentFailedAttempts: db.prepare(`
    SELECT COUNT(*) AS count FROM login_attempts
    WHERE ip_hash = ? AND success = 0 AND created_at > datetime('now', '-15 minutes')
  `),
};

module.exports = { db, statements };
