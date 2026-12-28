// PATCH /api/auth/profile
// Aktualisiert die optionale Bundeszugehörigkeit des angemeldeten Kontos.

import {
  apiError,
  isSameOrigin,
  json,
  methodNotAllowed,
  readJsonBody,
} from "../../_lib/http.js";
import {
  getSessionUser,
  normalizeBund,
  serializeUser,
} from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "PATCH") return methodNotAllowed("PATCH");
  if (!isSameOrigin(request)) return apiError(403, "Ungültige Herkunft der Anfrage.");

  try {
    const user = await getSessionUser(request, env);
    if (!user) return apiError(401, "Bitte zuerst anmelden.");

    const body = await readJsonBody(request);
    if (!body) return apiError(400, "Ungültige Anfrage.");
    const bund = normalizeBund(body.bund);
    await env.DB.prepare("UPDATE users SET bund = ? WHERE id = ?")
      .bind(bund, user.id)
      .run();

    return json({
      user: serializeUser({ bierspitz: user.bierspitz, bund, created_at: user.createdAt }),
    });
  } catch (error) {
    console.error("profile update failed", error);
    return apiError(500, "Profil konnte nicht gespeichert werden.");
  }
}
