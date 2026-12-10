// DB Schema — Speed Reader
import { exec } from './database.js';

export function initSchema() {
  exec(`
    CREATE TABLE IF NOT EXISTS users (
      id            TEXT PRIMARY KEY,
      username      TEXT UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role          TEXT NOT NULL CHECK(role IN ('admin','user')),
      display_name  TEXT,
      default_wpm   INTEGER DEFAULT 300,
      font_size     INTEGER DEFAULT 2,
      use_dyslexic_font INTEGER DEFAULT 0,
      theme         TEXT DEFAULT 'light',
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS invites (
      id         TEXT PRIMARY KEY,
      username   TEXT NOT NULL,
      token      TEXT UNIQUE NOT NULL,
      used       INTEGER DEFAULT 0,
      used_by    TEXT,
      created_at TEXT DEFAULT (datetime('now')),
      expires_at TEXT
    );

    CREATE TABLE IF NOT EXISTS items (
      id            TEXT PRIMARY KEY,
      user_id       TEXT NOT NULL REFERENCES users(id),
      type          TEXT NOT NULL CHECK(type IN ('file','url')),
      title         TEXT NOT NULL,
      tags          TEXT DEFAULT '[]',
      source_url    TEXT,
      content       TEXT NOT NULL,
      word_count    INTEGER DEFAULT 0,
      per_item_wpm  INTEGER,
      last_word_index INTEGER DEFAULT 0,
      percent       INTEGER DEFAULT 0,
      created_at    TEXT DEFAULT (datetime('now')),
      updated_at    TEXT DEFAULT (datetime('now')),
      last_read_at  TEXT
    );

    CREATE INDEX IF NOT EXISTS idx_items_user ON items(user_id, last_read_at);
  `);
}
