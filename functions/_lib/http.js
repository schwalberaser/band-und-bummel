// functions/_lib/http.js
// Kleine HTTP-Helfer für Cloudflare Pages Functions (Web-Standards, keine Abhängigkeiten).

export const SESSION_COOKIE = "bb_session";
export const SESSION_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 Tage

const JSON_HEADERS = {
  "Content-Type": "application/json; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Content-Type-Options": "nosniff",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
};

export function json(data, { status = 200, headers = {} } = {}) {
  const resultHeaders = new Headers(JSON_HEADERS);
  for (const [key, value] of Object.entries(headers)) {
    if (Array.isArray(value)) {
      for (const item of value) resultHeaders.append(key, item);
    } else if (value !== undefined && value !== null) {
      resultHeaders.set(key, String(value));
    }
  }
  return new Response(JSON.stringify(data), { status, headers: resultHeaders });
}

export function apiError(status, message) {
  return json({ error: message }, { status });
}

export function methodNotAllowed(allow) {
  return json(
    { error: "Methode nicht erlaubt." },
    { status: 405, headers: { Allow: allow } }
  );
}

export async function readJsonBody(request, { maxBytes = 8192 } = {}) {
  try {
    const text = await request.text();
    if (text.length > maxBytes) return null;
    const data = JSON.parse(text);
    if (!data || typeof data !== "object" || Array.isArray(data)) return null;
    return data;
  } catch {
    return null;
  }
}

/**
 * Same-Origin-Schutz für schreibende Anfragen (zusätzlich zu SameSite=Lax).
 * Anfragen ohne Origin-Header (z. B. curl) werden nicht blockiert, da sie
 * kein fremdes Browser-Cookie mitsenden können.
 */
export function isSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return true;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

export function getCookie(request, name) {
  const header = request.headers.get("Cookie") || "";
  for (const part of header.split(";")) {
    const index = part.indexOf("=");
    if (index === -1) continue;
    const key = part.slice(0, index).trim();
    if (key !== name) continue;
    const rawValue = part.slice(index + 1).trim();
    try {
      return decodeURIComponent(rawValue);
    } catch {
      return rawValue;
    }
  }
  return null;
}

function cookieAttributes(request, maxAge) {
  const secure = new URL(request.url).protocol === "https:";
  return [
    "Path=/",
    "HttpOnly",
    "SameSite=Lax",
    `Max-Age=${maxAge}`,
    secure ? "Secure" : null,
  ]
    .filter(Boolean)
    .join("; ");
}

export function sessionCookie(request, token) {
  return `${SESSION_COOKIE}=${encodeURIComponent(token)}; ${cookieAttributes(
    request,
    SESSION_TTL_SECONDS
  )}`;
}

export function clearSessionCookie(request) {
  return `${SESSION_COOKIE}=; ${cookieAttributes(request, 0)}`;
}
