// GET /api/auth/me
// Liefert das angemeldete Konto samt Highscores oder user: null.

import { json, methodNotAllowed } from "../../_lib/http.js";
import {
  getSessionUser,
  listHighscores,
  serializeUser,
} from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "GET") return methodNotAllowed("GET");

  try {
    const user = await getSessionUser(request, env);
    if (!user) return json({ user: null, highscores: [] });
    const highscores = await listHighscores(env.DB, user);
    return json({ user: serializeUser(user), highscores });
  } catch (error) {
    console.error("me failed", error);
    return json(
      { error: "Kontodienst ist derzeit nicht erreichbar." },
      { status: 500 }
    );
  }
}
