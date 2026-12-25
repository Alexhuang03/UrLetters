import { mkdirSync } from "node:fs";
import { dirname } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { PLAIN } from "../shared/api.ts";

const ADDED = [
  ["letters", "cover", "TEXT NOT NULL DEFAULT ''"],
  ["letters", "look", `TEXT NOT NULL DEFAULT '${JSON.stringify(PLAIN)}'`],
  ["users", "verified", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "code", "TEXT"],
  ["users", "code_expires", "INTEGER"],
  ["users", "code_tries", "INTEGER NOT NULL DEFAULT 0"],
  ["users", "created_at", "INTEGER"],
  ["users", "privacy", "TEXT"],
  ["users", "privacy_at", "INTEGER"],
];

export function openDb(path: string) {
  mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA secure_delete = ON;
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      pass BLOB NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS sessions (
      hash BLOB PRIMARY KEY,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      expires_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS letters (
      id INTEGER PRIMARY KEY,
      token TEXT NOT NULL UNIQUE,
      user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      body TEXT NOT NULL,
      signature TEXT NOT NULL,
      created_at INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS photos (
      letter_id INTEGER NOT NULL REFERENCES letters(id) ON DELETE CASCADE,
      n INTEGER NOT NULL,
      type TEXT NOT NULL,
      data BLOB NOT NULL,
      PRIMARY KEY (letter_id, n)
    ) STRICT;
    CREATE INDEX IF NOT EXISTS letters_user ON letters(user_id);
    CREATE INDEX IF NOT EXISTS sessions_expiry ON sessions(expires_at);
  `);
  // columns added since the first release, also to databases created before them
  for (const [table, column, type] of ADDED) {
    if (!db.prepare("SELECT 1 FROM pragma_table_info(?) WHERE name = ?").get(table, column)) {
      db.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${type}`);
    }
  }
  return db;
}
