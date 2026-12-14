-- Additive migration. Waline owns wl_Users, wl_Comment and wl_Counter.
CREATE TABLE IF NOT EXISTS rl_codes (
  address TEXT PRIMARY KEY,
  proof TEXT NOT NULL,
  sent INTEGER NOT NULL,
  attempts INTEGER NOT NULL DEFAULT 0
);
CREATE TABLE IF NOT EXISTS rl_limits (
  id TEXT PRIMARY KEY,
  until INTEGER NOT NULL,
  hits INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS rl_sessions (
  digest TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL,
  expires INTEGER NOT NULL
);
CREATE INDEX IF NOT EXISTS rl_session_expiry ON rl_sessions(expires);
