// DELETE /api/auth/account
// Löscht das angemeldete Spielerkonto inklusive Sitzungen und Highscores.

import {
  apiError,
  isSameOrigin,
  json,
  methodNotAllowed,
  readJsonBody,
  clearSessionCookie,
} from "../../_lib/http.js";
import { verifyPassword } from "../../_lib/crypto.js";
import {
  RATE_LIMITS,
  consumeRateLimit,
  rateLimitResponse,
} from "../../_lib/rateLimit.js";
import {
  findUserByKey,
  getSessionUser,
  normalizePassword,
  bierspitzKey,
} from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "DELETE") return methodNotAllowed("DELETE");
  if (!isSameOrigin(request)) return apiError(403, "Ungültige Herkunft der Anfrage.");

  try {
    const user = await getSessionUser(request, env);
    if (!user) return apiError(401, "Bitte zuerst anmelden.");

    const limit = await consumeRateLimit(
      env.DB,
      `delete:user:${user.id}`,
      RATE_LIMITS.deletePerUser
    );
    if (!limit.allowed) {
      return rateLimitResponse(limit.retryAfterSeconds);
    }

    const body = await readJsonBody(request);
    if (!body) return apiError(400, "Ungültige Anfrage.");
    const password = normalizePassword(body.password);
    const row = await findUserByKey(env.DB, bierspitzKey(user.bierspitz));
    const valid = row ? await verifyPassword(password, row.password_hash) : false;
    if (!row || !valid) {
      return apiError(403, "Passwort ist falsch.");
    }

    await env.DB.batch([
      env.DB.prepare("DELETE FROM sessions WHERE user_id = ?").bind(row.id),
      env.DB.prepare("DELETE FROM highscores WHERE user_id = ?").bind(row.id),
      env.DB.prepare("DELETE FROM users WHERE id = ?").bind(row.id),
    ]);

    return json(
      { ok: true },
      { headers: { "Set-Cookie": clearSessionCookie(request) } }
    );
  } catch (error) {
    console.error("account delete failed", error);
    return apiError(500, "Konto konnte nicht gelöscht werden.");
  }
}
