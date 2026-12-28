// POST /api/auth/register
// Legt ein Spielerkonto (Bierspitz + Passwort + optionaler Bund) an.

import {
  apiError,
  isSameOrigin,
  json,
  methodNotAllowed,
  readJsonBody,
} from "../../_lib/http.js";
import { hashPassword } from "../../_lib/crypto.js";
import {
  RATE_LIMITS,
  consumeRateLimit,
  getClientIp,
  rateLimitResponse,
} from "../../_lib/rateLimit.js";
import {
  bierspitzKey,
  createSession,
  findUserByKey,
  listHighscores,
  normalizeBund,
  serializeUser,
  validateBierspitz,
  validatePassword,
} from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return methodNotAllowed("POST");
  if (!isSameOrigin(request)) return apiError(403, "Ungültige Herkunft der Anfrage.");

  const body = await readJsonBody(request);
  if (!body) return apiError(400, "Ungültige Anfrage.");

  const nameCheck = validateBierspitz(body.bierspitz);
  if (!nameCheck.ok) return apiError(400, nameCheck.error);
  const passwordCheck = validatePassword(body.password);
  if (!passwordCheck.ok) return apiError(400, passwordCheck.error);

  const bierspitz = nameCheck.value;
  const nameKey = bierspitzKey(bierspitz);
  const bund = normalizeBund(body.bund);

  try {
    const ipLimit = await consumeRateLimit(
      env.DB,
      `register:ip:${getClientIp(request)}`,
      RATE_LIMITS.registerPerIp
    );
    if (!ipLimit.allowed) {
      return rateLimitResponse(ipLimit.retryAfterSeconds);
    }

    const existing = await findUserByKey(env.DB, nameKey);
    if (existing) {
      return apiError(409, "Dieser Bierspitz ist bereits als Konto vergeben.");
    }

    const passwordHash = await hashPassword(passwordCheck.value);
    const createdAt = new Date().toISOString();
    let result;
    try {
      result = await env.DB.prepare(
        "INSERT INTO users (bierspitz, name_key, bund, password_hash, created_at) VALUES (?, ?, ?, ?, ?)"
      )
        .bind(bierspitz, nameKey, bund, passwordHash, createdAt)
        .run();
    } catch (error) {
      if (String(error?.message || error).includes("UNIQUE")) {
        return apiError(409, "Dieser Bierspitz ist bereits als Konto vergeben.");
      }
      throw error;
    }

    const userId =
      result?.meta?.last_row_id ??
      (await findUserByKey(env.DB, nameKey))?.id;
    if (!userId) throw new Error("Konto konnte nicht angelegt werden.");

    const user = {
      id: userId,
      bierspitz,
      bund,
      createdAt,
    };
    const session = await createSession(env.DB, request, userId);
    const highscores = await listHighscores(env.DB, user);

    return json(
      { user: serializeUser(user), highscores },
      { status: 201, headers: { "Set-Cookie": session.cookie } }
    );
  } catch (error) {
    console.error("register failed", error);
    return apiError(500, "Registrierung ist derzeit nicht möglich. Bitte später erneut versuchen.");
  }
}
