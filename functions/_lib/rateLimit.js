// functions/_lib/rateLimit.js
// Einfaches, D1-gestütztes Rate-Limiting gegen Passwort-Brute-Force und
// Massenregistrierungen. Zählt Versuche in festen Zeitfenstern pro Schlüssel.

import { json } from "./http.js";

export const RATE_LIMITS = {
  // Anmeldeversuche pro IP (verhindert Passwort-Spraying über viele Konten).
  loginPerIp: { max: 40, windowMs: 15 * 60 * 1000 },
  // Fehlgeschlagene Anmeldeversuche pro Konto (verhindert gezieltes Raten).
  loginPerAccount: { max: 10, windowMs: 15 * 60 * 1000 },
  // Kontoerstellungen pro IP.
  registerPerIp: { max: 8, windowMs: 60 * 60 * 1000 },
  // Passwortbestätigungen beim Löschen pro Konto.
  deletePerUser: { max: 5, windowMs: 15 * 60 * 1000 },
};

export function getClientIp(request) {
  const ip = request.headers.get("CF-Connecting-IP");
  return (ip && ip.trim()) || "unknown";
}

export function rateLimitMessage(retryAfterSeconds) {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `Zu viele Versuche. Bitte in ${minutes} ${
    minutes === 1 ? "Minute" : "Minuten"
  } erneut versuchen.`;
}

export function rateLimitResponse(retryAfterSeconds) {
  const seconds = Math.max(1, Math.ceil(retryAfterSeconds));
  return json(
    { error: rateLimitMessage(seconds) },
    { status: 429, headers: { "Retry-After": String(seconds) } }
  );
}

/**
 * Zählt einen Versuch für `key` und prüft, ob das Limit überschritten ist.
 * Abgelaufene Zähler werden beim nächsten Zugriff automatisch zurückgesetzt.
 */
export async function consumeRateLimit(db, key, limit, now = Date.now()) {
  const resetAt = now + limit.windowMs;
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, count, reset_at) VALUES (?, 1, ?)
       ON CONFLICT(key) DO UPDATE SET
         count = CASE WHEN rate_limits.reset_at <= ? THEN 1 ELSE rate_limits.count + 1 END,
         reset_at = CASE WHEN rate_limits.reset_at <= ? THEN ? ELSE rate_limits.reset_at END
       RETURNING count, reset_at`
    )
    .bind(key, resetAt, now, now, resetAt)
    .first();

  // Gelegentlich abgelaufene Einträge aufräumen (kein zusätzlicher Schreibzugriff pro Anfrage).
  if (Math.random() < 0.05) {
    try {
      await db.prepare("DELETE FROM rate_limits WHERE reset_at <= ?").bind(now).run();
    } catch {
      // Aufräumen darf den eigentlichen Request nicht blockieren.
    }
  }

  if (!row) return { allowed: true, retryAfterSeconds: 0 };
  const count = Number(row.count) || 0;
  if (count > limit.max) {
    return {
      allowed: false,
      retryAfterSeconds: Math.max(
        1,
        Math.ceil((Number(row.reset_at) - now) / 1000)
      ),
    };
  }
  return { allowed: true, retryAfterSeconds: 0 };
}

export async function clearRateLimits(db, keys) {
  const unique = [...new Set(keys.filter(Boolean))];
  if (unique.length === 0) return;
  try {
    await db.batch(
      unique.map((key) =>
        db.prepare("DELETE FROM rate_limits WHERE key = ?").bind(key)
      )
    );
  } catch {
    // Bereinigen ist optional; ein Fehler darf eine erfolgreiche Anmeldung nicht verhindern.
  }
}
