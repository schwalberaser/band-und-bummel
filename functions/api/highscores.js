// /api/highscores
// GET    -> Top 10 des angemeldeten Kontos
// POST   -> neuen Highscore-Eintrag speichern (Score wird serverseitig berechnet)
// DELETE -> alle Highscores des Kontos löschen

import {
  apiError,
  isSameOrigin,
  json,
  methodNotAllowed,
  readJsonBody,
} from "../_lib/http.js";
import {
  getSessionUser,
  listHighscores,
  mapHighscoreRow,
  pruneHighscores,
} from "../_lib/store.js";

function clampInt(value, min, max, fallback = 0) {
  const num = Number(value);
  if (!Number.isFinite(num)) return fallback;
  return Math.min(max, Math.max(min, Math.round(num)));
}

function cleanText(value, maxLength) {
  return String(value ?? "")
    .replace(/[\u0000-\u001f\u007f]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, maxLength);
}

function computeScore(reputationAvg, mood, pegel) {
  const moderation = 100 - pegel;
  const score = Math.round(reputationAvg * 0.5 + mood * 0.35 + moderation * 0.15);
  return Math.max(0, Math.min(100, score));
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!["GET", "POST", "DELETE"].includes(request.method)) {
    return methodNotAllowed("GET, POST, DELETE");
  }
  if (request.method !== "GET" && !isSameOrigin(request)) {
    return apiError(403, "Ungültige Herkunft der Anfrage.");
  }

  try {
    const user = await getSessionUser(request, env);
    if (!user) return apiError(401, "Bitte zuerst anmelden.");

    if (request.method === "GET") {
      const highscores = await listHighscores(env.DB, user);
      return json({ highscores });
    }

    if (request.method === "DELETE") {
      await env.DB.prepare("DELETE FROM highscores WHERE user_id = ?")
        .bind(user.id)
        .run();
      return json({ ok: true, highscores: [] });
    }

    const body = await readJsonBody(request);
    if (!body) return apiError(400, "Ungültige Anfrage.");

    const stops = clampInt(body.stops, 1, 100, 0);
    if (stops < 1) {
      return apiError(400, "Eine Route braucht mindestens ein Haus.");
    }
    const cityId = cleanText(body.cityId, 40) || "goettingen";
    const cityName = cleanText(body.cityName, 80) || cityId;
    const startTime = /^([01]\d|2[0-3]):([0-5]\d)$/.test(String(body.startTime ?? ""))
      ? String(body.startTime)
      : "";
    const reputationAvg = clampInt(body.reputationAvg, 0, 100, 0);
    const mood = clampInt(body.mood, 0, 100, 0);
    const pegel = clampInt(body.pegel, 0, 100, 0);
    const mode = body.mode === "verified_example" ? "verified_example" : "candidates";
    const score = computeScore(reputationAvg, mood, pegel);
    const finishedAt = new Date().toISOString();
    const id = crypto.randomUUID();

    await env.DB.prepare(
      `INSERT INTO highscores
         (id, user_id, city_id, city_name, stops, start_time, score,
          reputation_avg, mood, pegel, finished_at, mode)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        id,
        user.id,
        cityId,
        cityName,
        stops,
        startTime,
        score,
        reputationAvg,
        mood,
        pegel,
        finishedAt,
        mode
      )
      .run();
    await pruneHighscores(env.DB, user.id);

    const highscores = await listHighscores(env.DB, user);
    const entryRow = await env.DB.prepare(
      `SELECT id, ? AS bierspitz, ? AS bund, city_id, city_name, stops,
              start_time, score, reputation_avg, mood, pegel, finished_at, mode
         FROM highscores WHERE id = ? AND user_id = ?`
    )
      .bind(user.bierspitz, user.bund || "", id, user.id)
      .first();
    const entry = entryRow ? mapHighscoreRow(entryRow) : null;

    return json({ entry, highscores }, { status: 201 });
  } catch (error) {
    console.error("highscores failed", error);
    return apiError(500, "Highscores konnten nicht verarbeitet werden.");
  }
}
