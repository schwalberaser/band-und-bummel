// scripts/serve.mjs
//
// Kleiner, abhängigkeitsfreier HTTP-Server für Entwicklung und Vorschau.
// Standard: liefert public/, dist/src/ und data/ unter http://localhost:4173 aus.
// Mit --site: liefert ausschließlich den gebauten Veröffentlichungsordner site/.

import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const port = Number(process.env.PORT) || 4173;
const siteMode = process.argv.includes("--site");

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webmanifest": "application/manifest+json; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".ico": "image/x-icon",
  ".webp": "image/webp",
};

// Muss mit public/_headers übereinstimmen (dort für Netlify/Cloudflare Pages).
const CONTENT_SECURITY_POLICY = [
  "default-src 'self'",
  "script-src 'self'",
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: https://*.tile.openstreetmap.org",
  "connect-src 'self' https://router.project-osrm.org",
  "font-src 'self'",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const SECURITY_HEADERS = {
  "X-Content-Type-Options": "nosniff",
  "X-Frame-Options": "DENY",
  "Referrer-Policy": "strict-origin-when-cross-origin",
  "Permissions-Policy": "geolocation=(), camera=(), microphone=()",
  "Strict-Transport-Security": "max-age=31536000; includeSubDomains",
  "Content-Security-Policy": CONTENT_SECURITY_POLICY,
  "Cross-Origin-Opener-Policy": "same-origin",
};

const ALLOWED_ROOTS = siteMode
  ? [{ prefix: "/", dir: path.join(projectRoot, "site") }]
  : [
      { prefix: "/dist/src/", dir: path.join(projectRoot, "dist", "src") },
      { prefix: "/data/", dir: path.join(projectRoot, "data") },
      { prefix: "/", dir: path.join(projectRoot, "public") },
    ];

function resolveSafePath(urlPathname) {
  let cleanPath;
  try {
    cleanPath = decodeURIComponent(urlPathname.split("?")[0]);
  } catch {
    return null;
  }
  // Nullbytes und Backslashes haben in URLs nichts verloren.
  if (cleanPath.includes("\0") || cleanPath.includes("\\")) return null;
  const targetPath = cleanPath === "/" ? "/index.html" : cleanPath;

  for (const root of ALLOWED_ROOTS) {
    if (!targetPath.startsWith(root.prefix)) continue;
    const relative = targetPath.slice(root.prefix.length);
    const fullPath = path.resolve(root.dir, relative);
    if (!fullPath.startsWith(root.dir + path.sep) && fullPath !== root.dir) {
      return null;
    }
    return fullPath;
  }
  return null;
}

const server = http.createServer((req, res) => {
  if (!req.url || (req.method !== "GET" && req.method !== "HEAD")) {
    res.writeHead(405, { "Content-Type": "text/plain; charset=utf-8", Allow: "GET, HEAD" });
    res.end("Method Not Allowed");
    return;
  }

  // Statische Vorschau ohne Cloudflare Functions: Kontodienst als nicht
  // verfügbar melden, damit die App sauber in den Gastmodus wechselt.
  if (req.url.split("?")[0] === "/api/auth/me") {
    const body = JSON.stringify({ user: null, highscores: [], backend: false });
    res.writeHead(200, {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      ...SECURITY_HEADERS,
    });
    res.end(req.method === "HEAD" ? undefined : body);
    return;
  }

  const filePath = resolveSafePath(req.url);
  if (
    !filePath ||
    path.basename(filePath).startsWith(".") ||
    !fs.existsSync(filePath) ||
    fs.statSync(filePath).isDirectory() ||
    filePath.endsWith("_headers")
  ) {
    res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8", ...SECURITY_HEADERS });
    res.end("Not Found");
    return;
  }

  const ext = path.extname(filePath).toLowerCase();
  const contentType = MIME_TYPES[ext] ?? "application/octet-stream";

  res.writeHead(200, {
    "Content-Type": contentType,
    "Cache-Control": "no-store",
    ...SECURITY_HEADERS,
  });
  if (req.method === "HEAD") {
    res.end();
    return;
  }
  fs.createReadStream(filePath).pipe(res);
});

server.listen(port, "127.0.0.1", () => {
  const mode = siteMode ? "Veröffentlichungs-Build (site/)" : "Entwicklung (public/)";
  console.log(`Band & Bummel – ${mode} läuft auf http://localhost:${port}`);
});
