// scripts/generate-qr.mjs
//
// Erzeugt den QR-Code zur Spielseite als SVG und PNG unter public/qr/.
// Der QR-Code wird lokal erzeugt (kein externer Dienst) und kann über
// QR_TARGET_URL angepasst werden.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const outDir = path.join(projectRoot, "public", "qr");
const targetUrl = process.env.QR_TARGET_URL || "https://band-und-bummel.pages.dev/";

const options = {
  errorCorrectionLevel: "M",
  margin: 4,
  color: { dark: "#0f1620", light: "#ffffff" },
};

fs.mkdirSync(outDir, { recursive: true });

const svg = await QRCode.toString(targetUrl, { ...options, type: "svg", width: 512 });
fs.writeFileSync(path.join(outDir, "band-und-bummel-qr.svg"), svg, "utf8");
await QRCode.toFile(path.join(outDir, "band-und-bummel-qr.png"), targetUrl, {
  ...options,
  width: 1200,
});

console.log(`QR-Code erzeugt für ${targetUrl}`);
console.log(" - public/qr/band-und-bummel-qr.svg");
console.log(" - public/qr/band-und-bummel-qr.png");
