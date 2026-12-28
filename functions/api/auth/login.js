// POST /api/auth/login
// Meldet ein Spielerkonto mit Bierspitz und Passwort an.

import {
  apiError,
  isSameOrigin,
  json,
  methodNotAllowed,
  readJsonBody,
} from "../../_lib/http.js";
import { verifyPassword } from "../../_lib/crypto.js";
import {
  RATE_LIMITS,
  clearRateLimits,
  consumeRateLimit,
  getClientIp,
  rateLimitResponse,
} from "../../_lib/rateLimit.js";
import {
  bierspitzKey,
  createSession,
  findUserByKey,
  listHighscores,
  normalizePassword,
  serializeUser,
  validateBierspitz,
} from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return methodNotAllowed("POST");
  if (!isSameOrigin(request)) return apiError(403, "Ungültige Herkunft der Anfrage.");

  const body = await readJsonBody(request);
  if (!body) return apiError(400, "Ungültige Anfrage.");

  const nameCheck = validateBierspitz(body.bierspitz);
  const password = normalizePassword(body.password);
  if (!nameCheck.ok || password.length === 0 || password.length > 128) {
    return apiError(401, "Bierspitz oder Passwort ist falsch.");
  }

  const nameKey = bierspitzKey(nameCheck.value);
  try {
    // Rate-Limiting vor der teuren Passwortprüfung.
    const ipKey = `login:ip:${getClientIp(request)}`;
    const accountKey = `login:account:${nameKey}`;
    const ipLimit = await consumeRateLimit(
      env.DB,
      ipKey,
      RATE_LIMITS.loginPerIp
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }
    const accountLimit = await consumeRateLimit(
      env.DB,
      accountKey,
      RATE_LIMITS.loginPerAccount
    );
    if (!accountLimit.allowed) {
      return rateLimitResponse(accountLimit.retryAfterSeconds);
    }

    const row = await findUserByKey(env.DB, nameKey);
    const valid = row ? await verifyPassword(password, row.password_hash) : false;
    if (!row || !valid) {
      return apiError(401, "Bierspitz oder Passwort ist falsch.");
    }

    // Erfolgreiche Anmeldung setzt die Zähler zurück.
    await clearRateLimits(env.DB, [accountKey, ipKey]);

    const user = {
      id: row.id,
      bierspitz: row.bierspitz,
      bund: row.bund || "",
      createdAt: row.created_at || null,
    };
    const session = await createSession(env.DB, request, row.id);
    const highscores = await listHighscores(env.DB, user);

    return json(
      { user: serializeUser(user), highscores },
      { headers: { "Set-Cookie": session.cookie } }
    );
  } catch (error) {
    console.error("login failed", error);
    return apiError(500, "Anmeldung ist derzeit nicht möglich. Bitte später erneut versuchen.");
  }
}
