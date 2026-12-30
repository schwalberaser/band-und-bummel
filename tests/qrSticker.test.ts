// tests/qrSticker.test.ts
//
// Prüft den druckbaren QR-Aufkleber-Bogen:
// - der QR-Code (PNG) ist lesbar und führt zur Spielseite
// - die Druckvorlage enthält 8 Aufkleber, Druckbutton und Download-Links
// - die Vorlage nutzt keine externen Skripte und ist nicht indexiert
// - die Spielseite verlinkt den Aufkleber-Bogen

import { test } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import { createRequire } from "node:module";

// pngjs/jsQR werden ohne passende NodeNext-Typen als CommonJS geladen.
const require = createRequire(import.meta.url);
const { PNG } = require("pngjs") as {
  PNG: { sync: { read(buf: Buffer): { width: number; height: number; data: Buffer } } };
};
const jsQRModule = require("jsqr") as
  | ((data: Uint8ClampedArray, width: number, height: number) => { data: string } | null)
  | { default: (data: Uint8ClampedArray, width: number, height: number) => { data: string } | null };
const jsQR = typeof jsQRModule === "function" ? jsQRModule : jsQRModule.default;

const readPublic = (rel: string) =>
  fs.readFileSync(new URL(`../../public/${rel}`, import.meta.url));

const EXPECTED_URL = "https://band-und-bummel.pages.dev/";

test("QR-Code (PNG) ist lesbar und führt zur Spielseite", () => {
  const png = PNG.sync.read(readPublic("qr/band-und-bummel-qr.png"));
  const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
  assert.ok(decoded, "QR-Code konnte nicht dekodiert werden");
  assert.equal(decoded.data, EXPECTED_URL);

  const svg = readPublic("qr/band-und-bummel-qr.svg").toString("utf8");
  assert.match(svg, /<svg[^>]*xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
  assert.ok(svg.length > 200, "SVG wirkt unvollständig");
  // Logo ist als eingebettetes PNG in der Mitte hinterlegt (kein externer Abruf).
  assert.match(svg, /<image[^>]*href="data:image\/png;base64,/);

  // Auch das PNG trägt das farbige Logo in der Mitte (nicht nur Schwarz/Weiß).
  const center = (png.width >> 1);
  let colored = 0;
  for (let y = center - 60; y <= center + 60; y += 1) {
    for (let x = center - 60; x <= center + 60; x += 1) {
      const i = (png.width * y + x) << 2;
      const r = png.data[i];
      const g = png.data[i + 1];
      const b = png.data[i + 2];
      if (Math.max(r, g, b) - Math.min(r, g, b) > 30) colored += 1;
    }
  }
  assert.ok(colored > 500, "Logo in der Mitte des QR-Codes fehlt");
});

test("Druckvorlage: 8 Aufkleber, Druckbutton, Downloads und kein externes Skript", () => {
  const html = readPublic("qr-sticker.html").toString("utf8");
  const css = readPublic("qr-sticker.css").toString("utf8");
  const js = readPublic("qr-sticker.js").toString("utf8");

  const stickers = html.match(/<article class="sticker"/g) ?? [];
  assert.equal(stickers.length, 8, "Es müssen 8 Aufkleber auf dem Bogen sein");
  assert.match(html, /name="robots" content="noindex,nofollow"/);
  assert.match(html, /id="btn-print-stickers"/);
  assert.match(html, /href="\/qr\/band-und-bummel-qr\.svg"[^>]*download/);
  assert.match(html, /href="\/qr\/band-und-bummel-qr\.png"[^>]*download/);
  assert.match(html, /band-und-bummel\.pages\.dev/);
  assert.match(html, /href="\/qr-sticker\.css"/);
  assert.match(html, /src="\/qr-sticker\.js"/);
  assert.match(html, /src="\/qr\/band-und-bummel-qr\.svg"/);
  assert.doesNotMatch(html, /<script[^>]*src="https?:/i);
  assert.doesNotMatch(html, /<link[^>]*href="https?:/i);
  // Nur der erste Aufkleber ist für Screenreader gedacht; die übrigen sind Dekoration.
  assert.equal((html.match(/class="sticker" aria-hidden="true"/g) ?? []).length, 7);

  assert.match(css, /@page\s*\{[^}]*size:\s*A4 portrait/);
  assert.match(css, /@media print/);
  assert.match(css, /\.sticker-toolbar,[\s\S]*display:\s*none !important/);
  assert.match(js, /window\.print\(\)/);
});

test("Spielseite verlinkt den QR-Aufkleber-Bogen", () => {
  const html = readPublic("index.html").toString("utf8");
  assert.match(html, /href="\/qr-sticker\.html"[^>]*>[\s\S]*?QR-Aufkleber/);
});
