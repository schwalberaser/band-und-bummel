-- Besucherzähler: ein einzelner, aggregierter Zähler ohne Personenbezug.
-- Es werden keine IP-Adressen, Cookies oder Einzelbesuche gespeichert.
-- Wird über `wrangler d1 migrations apply DB --remote` (bzw. --local) eingespielt.

CREATE TABLE IF NOT EXISTS visits (
  id INTEGER PRIMARY KEY CHECK (id = 1),
  count INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL
);

INSERT OR IGNORE INTO visits (id, count, updated_at)
VALUES (1, 0, datetime('now'));
