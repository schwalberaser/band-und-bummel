// /api/visits
// GET  -> aktuellen Gesamtzähler lesen, ohne ihn zu verändern
// POST -> einen anonymen Seitenaufruf zählen und den neuen Stand liefern
//
// Datenschutz: Es wird ausschließlich ein aggregierter Zähler in D1 erhöht.
// IP-Adressen, Cookies oder einzelne Besuche werden nicht gespeichert.

import { apiError, isSameOrigin, json, methodNotAllowed } from "../_lib/http.js";

function readCount(row) {
  const count = Number(row?.count);
  return Number.isFinite(count) && count >= 0 ? Math.floor(count) : 0;
}

export async function onRequest(context) {
  const { request, env } = context;
  if (!["GET", "POST"].includes(request.method)) {
    return methodNotAllowed("GET, POST");
  }
  if (request.method === "POST" && !isSameOrigin(request)) {
    return apiError(403, "Ungültige Herkunft der Anfrage.");
  }

  try {
    if (request.method === "GET") {
      const row = await env.DB.prepare("SELECT count FROM visits WHERE id = 1").first();
      return json({ count: readCount(row) });
    }

    const now = new Date().toISOString();
    const row = await env.DB.prepare(
      `INSERT INTO visits (id, count, updated_at) VALUES (1, 1, ?)
       ON CONFLICT(id) DO UPDATE SET
         count = visits.count + 1,
         updated_at = excluded.updated_at
       RETURNING count`
    )
      .bind(now)
      .first();
    return json({ count: readCount(row) });
  } catch (error) {
    console.error("visits failed", error);
    return apiError(500, "Besucherzähler konnte nicht aktualisiert werden.");
  }
}
