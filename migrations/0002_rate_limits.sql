-- Rate-Limiting für Anmeldung, Registrierung und Kontolöschung.
-- Wird über `wrangler d1 migrations apply DB --remote` (bzw. --local) eingespielt.

CREATE TABLE IF NOT EXISTS rate_limits (
  key TEXT PRIMARY KEY,
  count INTEGER NOT NULL,
  reset_at INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limits_reset_at ON rate_limits(reset_at);
