// functions/_lib/store.js
// Validierung und Datenbankzugriffe (Cloudflare D1) für Konten und Highscores.

import {
  SESSION_COOKIE,
  SESSION_TTL_SECONDS,
  clearSessionCookie,
  getCookie,
  sessionCookie,
} from "./http.js";
import { randomToken, sha256Hex } from "./crypto.js";

export const BIERSPITZ_MAX_LENGTH = 32;
export const BUND_MAX_LENGTH = 48;
export const PASSWORD_MIN_LENGTH = 8;
export const PASSWORD_MAX_LENGTH = 128;
const MAX_SCORES_PER_USER = 100;

export function normalizeBierspitz(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BIERSPITZ_MAX_LENGTH);
}

export function bierspitzKey(value) {
  return normalizeBierspitz(value).toLocaleLowerCase("de-DE");
}

export function normalizeBund(value) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, BUND_MAX_LENGTH);
}

export function normalizePassword(value) {
  return typeof value === "string" ? value.normalize("NFKC") : "";
}

export function validateBierspitz(value) {
  const bierspitz = normalizeBierspitz(value);
  if (bierspitz.length < 2) {
    return { ok: false, error: "Der Bierspitz muss mindestens 2 Zeichen lang sein." };
  }
  return { ok: true, value: bierspitz };
}

export function validatePassword(value) {
  const password = normalizePassword(value);
  if (password.length < PASSWORD_MIN_LENGTH) {
    return {
      ok: false,
      error: `Das Passwort muss mindestens ${PASSWORD_MIN_LENGTH} Zeichen lang sein.`,
    };
  }
  if (password.length > PASSWORD_MAX_LENGTH) {
    return {
      ok: false,
      error: `Das Passwort darf höchstens ${PASSWORD_MAX_LENGTH} Zeichen lang sein.`,
    };
  }
  return { ok: true, value: password };
}

export function serializeUser(row) {
  return {
    bierspitz: row.bierspitz,
    bund: row.bund || "",
    createdAt: row.created_at ?? row.createdAt ?? null,
  };
}

export function mapHighscoreRow(row) {
  return {
    id: row.id,
    bierspitz: row.bierspitz,
    bund: row.bund || "",
    cityId: row.city_id,
    cityName: row.city_name,
    stops: Number(row.stops) || 0,
    startTime: row.start_time || "",
    score: Number(row.score) || 0,
    reputationAvg: Number(row.reputation_avg) || 0,
    mood: Number(row.mood) || 0,
    pegel: Number(row.pegel) || 0,
    finishedAt: row.finished_at,
    mode: row.mode === "verified_example" ? "verified_example" : "candidates",
  };
}

export async function findUserByKey(db, nameKey) {
  return db
    .prepare(
      "SELECT id, bierspitz, name_key, bund, password_hash, created_at FROM users WHERE name_key = ?"
    )
    .bind(nameKey)
    .first();
}

export async function createSession(db, request, userId) {
  const token = randomToken(32);
  const tokenHash = await sha256Hex(token);
  const now = Date.now();
  const expiresAt = now + SESSION_TTL_SECONDS * 1000;
  // Abgelaufene Sitzungen gelegentlich aufräumen.
  await db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now).run();
  await db
    .prepare(
      "INSERT INTO sessions (token_hash, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)"
    )
    .bind(tokenHash, userId, expiresAt, new Date(now).toISOString())
    .run();
  return { token, tokenHash, cookie: sessionCookie(request, token) };
}

/**
 * Liefert das angemeldete Konto zur Session-Cookie oder null.
 */
export async function getSessionUser(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (!token || token.length > 200) return null;
  const tokenHash = await sha256Hex(token);
  const row = await env.DB.prepare(
    `SELECT u.id, u.bierspitz, u.bund, u.created_at, s.expires_at
       FROM sessions s
       JOIN users u ON u.id = s.user_id
      WHERE s.token_hash = ?`
  )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (Number(row.expires_at) <= Date.now()) {
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
    return null;
  }
  return {
    id: row.id,
    bierspitz: row.bierspitz,
    bund: row.bund || "",
    createdAt: row.created_at || null,
    sessionHash: tokenHash,
  };
}

export async function deleteSessionByRequest(request, env) {
  const token = getCookie(request, SESSION_COOKIE);
  if (token) {
    const tokenHash = await sha256Hex(token);
    await env.DB.prepare("DELETE FROM sessions WHERE token_hash = ?")
      .bind(tokenHash)
      .run();
  }
  return clearSessionCookie(request);
}

export async function listHighscores(db, user) {
  const { results } = await db
    .prepare(
      `SELECT h.id, ? AS bierspitz, ? AS bund, h.city_id, h.city_name, h.stops,
              h.start_time, h.score, h.reputation_avg, h.mood, h.pegel,
              h.finished_at, h.mode
         FROM highscores h
        WHERE h.user_id = ?
        ORDER BY h.score DESC, h.finished_at ASC
        LIMIT 10`
    )
    .bind(user.bierspitz, user.bund || "", user.id)
    .all();
  return (results || []).map(mapHighscoreRow);
}

export async function pruneHighscores(db, userId) {
  await db
    .prepare(
      `DELETE FROM highscores
        WHERE user_id = ?
          AND id NOT IN (
            SELECT id FROM highscores
             WHERE user_id = ?
             ORDER BY score DESC, finished_at ASC
             LIMIT ?
          )`
    )
    .bind(userId, userId, MAX_SCORES_PER_USER)
    .run();
}
