-- Benutzerkonten, Sitzungen und Highscores für Band & Bummel.
-- Wird über `wrangler d1 migrations apply DB --remote` (bzw. --local) eingespielt.

PRAGMA foreign_keys = ON;

CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  bierspitz TEXT NOT NULL,
  name_key TEXT NOT NULL UNIQUE,
  bund TEXT NOT NULL DEFAULT '',
  password_hash TEXT NOT NULL,
  created_at TEXT NOT NULL
);

CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires_at INTEGER NOT NULL,
  created_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires ON sessions(expires_at);

CREATE TABLE IF NOT EXISTS highscores (
  id TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  city_id TEXT NOT NULL,
  city_name TEXT NOT NULL,
  stops INTEGER NOT NULL,
  start_time TEXT NOT NULL,
  score INTEGER NOT NULL,
  reputation_avg INTEGER NOT NULL,
  mood INTEGER NOT NULL,
  pegel INTEGER NOT NULL,
  finished_at TEXT NOT NULL,
  mode TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_highscores_user_rank
  ON highscores(user_id, score DESC, finished_at ASC);
