const fs = require('fs');
const path = require('path');
const Database = require('better-sqlite3');

const BACKEND_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_DB_PATH = path.join(BACKEND_ROOT, 'database', 'employees.db');

let dbInstance = null;

function resolveDbPath() {
  const configuredPath = process.env.DB_PATH;
  if (!configuredPath) {
    return DEFAULT_DB_PATH;
  }

  return path.isAbsolute(configuredPath)
    ? configuredPath
    : path.resolve(BACKEND_ROOT, configuredPath);
}

const CREATE_EMPLOYEES_TABLE_SQL = `
  CREATE TABLE IF NOT EXISTS employees (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL CHECK (TRIM(name) <> ''),
    department TEXT NOT NULL CHECK (TRIM(department) <> ''),
    job_role TEXT NOT NULL CHECK (TRIM(job_role) <> ''),
    experience INTEGER NOT NULL CHECK (experience >= 0),
    salary REAL NOT NULL CHECK (salary >= 0),
    joining_date DATE NOT NULL CHECK (TRIM(joining_date) <> ''),
    created_at DATETIME DEFAULT CURRENT_TIMESTAMP
  );
`;

function initDatabase() {
  if (dbInstance) {
    return dbInstance;
  }

  const dbPath = resolveDbPath();
  fs.mkdirSync(path.dirname(dbPath), { recursive: true });

  const db = new Database(dbPath);

  // Configure durability and concurrency for persistent local storage.
  db.pragma('journal_mode = WAL');
  db.pragma('synchronous = FULL');
  db.pragma('foreign_keys = ON');
  db.pragma('busy_timeout = 5000');

  // Create the schema automatically without modifying existing records.
  db.exec(CREATE_EMPLOYEES_TABLE_SQL);

  dbInstance = db;
  console.log(`SQLite database connected and initialized at: ${dbPath}`);
  return dbInstance;
}

function getDatabase() {
  if (!dbInstance) {
    return initDatabase();
  }
  return dbInstance;
}

function closeDatabase() {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
    console.log('SQLite database connection closed.');
  }
}

module.exports = {
  initDatabase,
  getDatabase,
  closeDatabase,
  resolveDbPath,
};
