// POST /api/auth/logout
// Beendet die Sitzung und löscht das Session-Cookie.

import { isSameOrigin, json, methodNotAllowed } from "../../_lib/http.js";
import { deleteSessionByRequest } from "../../_lib/store.js";

export async function onRequest(context) {
  const { request, env } = context;
  if (request.method !== "POST") return methodNotAllowed("POST");
  if (!isSameOrigin(request)) {
    return json({ error: "Ungültige Herkunft der Anfrage." }, { status: 403 });
  }

  try {
    const cookie = await deleteSessionByRequest(request, env);
    return json({ ok: true }, { headers: { "Set-Cookie": cookie } });
  } catch (error) {
    console.error("logout failed", error);
    return json(
      { error: "Abmeldung ist derzeit nicht möglich." },
      { status: 500 }
    );
  }
}
