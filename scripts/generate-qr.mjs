// scripts/generate-qr.mjs
//
// Erzeugt den QR-Code zur Spielseite als SVG und PNG unter public/qr/.
// Der QR-Code wird lokal erzeugt (kein externer Dienst), nutzt die höchste
// Fehlerkorrekturstufe (H) und trägt das Band-&-Bummel-Logo in der Mitte.
// Das Ziel kann über QR_TARGET_URL angepasst werden.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import QRCode from "qrcode";
import { PNG } from "pngjs";
import jsQR from "jsqr";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const projectRoot = path.resolve(__dirname, "..");
const outDir = path.join(projectRoot, "public", "qr");
const targetUrl = process.env.QR_TARGET_URL || "https://band-und-bummel.pages.dev/";

const DARK = [0x0f, 0x16, 0x20];
const LIGHT = [0xff, 0xff, 0xff];
const MARGIN_MODULES = 4;
// Anteil von Logo und weißer Platte an der gesamten Bildbreite (inkl. Rand).
// Die Fehlerkorrekturstufe H verkraftet bis zu ~30 % Verdeckung.
const LOGO_RATIO = 0.26;
const PLATE_RATIO = 0.29;

const logoPath = path.join(projectRoot, "public", "logo.png");
const logoPng = PNG.sync.read(fs.readFileSync(logoPath));

function createQrMatrix(text) {
  const qr = QRCode.create(text, { errorCorrectionLevel: "H" });
  const modules = qr.modules.size;
  const data = qr.modules.data;
  const total = modules + MARGIN_MODULES * 2;
  const isDark = (row, col) =>
    row >= 0 && col >= 0 && row < modules && col < modules && Boolean(data[row * modules + col]);
  return { modules, total, isDark };
}

function fillRect(png, x0, y0, w, h, rgb) {
  const x1 = x0 + w;
  const y1 = y0 + h;
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const i = (png.width * y + x) << 2;
      png.data[i] = rgb[0];
      png.data[i + 1] = rgb[1];
      png.data[i + 2] = rgb[2];
      png.data[i + 3] = 255;
    }
  }
}

function fillRoundedRect(png, x0, y0, w, h, radius, rgb) {
  const x1 = x0 + w;
  const y1 = y0 + h;
  const r = Math.min(radius, w / 2, h / 2);
  for (let y = y0; y < y1; y += 1) {
    for (let x = x0; x < x1; x += 1) {
      const px = x + 0.5;
      const py = y + 0.5;
      const cx = Math.min(Math.max(px, x0 + r), x1 - r);
      const cy = Math.min(Math.max(py, y0 + r), y1 - r);
      const dx = px - cx;
      const dy = py - cy;
      if (dx * dx + dy * dy > r * r) continue;
      const i = (png.width * y + x) << 2;
      png.data[i] = rgb[0];
      png.data[i + 1] = rgb[1];
      png.data[i + 2] = rgb[2];
      png.data[i + 3] = 255;
    }
  }
}

// Verkleinert das Logo per Box-Filter (Alpha-gewichtet) und legt es über das Zielbild.
function compositeLogo(dest, src, dx, dy, dw, dh) {
  const sxStep = src.width / dw;
  const syStep = src.height / dh;
  for (let y = 0; y < dh; y += 1) {
    const sy0 = y * syStep;
    const sy1 = (y + 1) * syStep;
    const iy0 = Math.floor(sy0);
    const iy1 = Math.min(src.height, Math.ceil(sy1));
    for (let x = 0; x < dw; x += 1) {
      const sx0 = x * sxStep;
      const sx1 = (x + 1) * sxStep;
      const ix0 = Math.floor(sx0);
      const ix1 = Math.min(src.width, Math.ceil(sx1));
      let sumA = 0;
      let sumR = 0;
      let sumG = 0;
      let sumB = 0;
      let samples = 0;
      for (let sy = iy0; sy < iy1; sy += 1) {
        const wy = Math.max(0, Math.min(sy + 1, sy1) - Math.max(sy, sy0));
        for (let sx = ix0; sx < ix1; sx += 1) {
          const wx = Math.max(0, Math.min(sx + 1, sx1) - Math.max(sx, sx0));
          const weight = wx * wy;
          const i = (src.width * sy + sx) << 2;
          const a = (src.data[i + 3] / 255) * weight;
          sumA += a;
          sumR += src.data[i] * a;
          sumG += src.data[i + 1] * a;
          sumB += src.data[i + 2] * a;
          samples += weight;
        }
      }
      if (samples <= 0 || sumA <= 0) continue;
      const alpha = sumA / samples;
      const r = sumR / sumA;
      const g = sumG / sumA;
      const b = sumB / sumA;
      const tx = dx + x;
      const ty = dy + y;
      if (tx < 0 || ty < 0 || tx >= dest.width || ty >= dest.height) continue;
      const j = (dest.width * ty + tx) << 2;
      dest.data[j] = Math.round(r * alpha + dest.data[j] * (1 - alpha));
      dest.data[j + 1] = Math.round(g * alpha + dest.data[j + 1] * (1 - alpha));
      dest.data[j + 2] = Math.round(b * alpha + dest.data[j + 2] * (1 - alpha));
      dest.data[j + 3] = 255;
    }
  }
}

function renderPng(qr) {
  const scale = Math.max(8, Math.round(1200 / qr.total));
  const size = qr.total * scale;
  const png = new PNG({ width: size, height: size });
  fillRect(png, 0, 0, size, size, LIGHT);
  for (let row = 0; row < qr.modules; row += 1) {
    for (let col = 0; col < qr.modules; col += 1) {
      if (!qr.isDark(row, col)) continue;
      fillRect(
        png,
        (col + MARGIN_MODULES) * scale,
        (row + MARGIN_MODULES) * scale,
        scale,
        scale,
        DARK
      );
    }
  }

  const plate = Math.round(size * PLATE_RATIO);
  const plateX = Math.round((size - plate) / 2);
  const plateY = plateX;
  fillRoundedRect(png, plateX, plateY, plate, plate, Math.round(plate * 0.18), LIGHT);
  const logo = Math.round(size * LOGO_RATIO);
  const logoX = Math.round((size - logo) / 2);
  const logoY = logoX;
  compositeLogo(png, logoPng, logoX, logoY, logo, logo);
  return png;
}

function renderSvg(qr) {
  const { total, modules } = qr;
  const parts = [];
  for (let row = 0; row < modules; row += 1) {
    let col = 0;
    while (col < modules) {
      if (!qr.isDark(row, col)) {
        col += 1;
        continue;
      }
      const start = col;
      while (col < modules && qr.isDark(row, col)) col += 1;
      const len = col - start;
      parts.push(
        `M${start + MARGIN_MODULES} ${row + MARGIN_MODULES}h${len}v1h-${len}z`
      );
    }
  }
  const pathData = parts.join("");
  const plate = total * PLATE_RATIO;
  const logo = total * LOGO_RATIO;
  const platePos = (total - plate) / 2;
  const logoPos = (total - logo) / 2;
  const logoBase64 = fs.readFileSync(logoPath).toString("base64");
  const darkHex = `#${DARK.map((v) => v.toString(16).padStart(2, "0")).join("")}`;

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 ${total} ${total}" role="img" aria-label="QR-Code zu Band &amp; Bummel">`,
    `<rect width="${total}" height="${total}" fill="#ffffff"/>`,
    `<path d="${pathData}" fill="${darkHex}"/>`,
    `<rect x="${platePos.toFixed(3)}" y="${platePos.toFixed(3)}" width="${plate.toFixed(3)}" height="${plate.toFixed(3)}" rx="${(plate * 0.18).toFixed(3)}" fill="#ffffff"/>`,
    `<image x="${logoPos.toFixed(3)}" y="${logoPos.toFixed(3)}" width="${logo.toFixed(3)}" height="${logo.toFixed(3)}" preserveAspectRatio="xMidYMid meet" href="data:image/png;base64,${logoBase64}"/>`,
    "</svg>",
    "",
  ].join("\n");
}

fs.mkdirSync(outDir, { recursive: true });
const qr = createQrMatrix(targetUrl);
const png = renderPng(qr);
const pngPath = path.join(outDir, "band-und-bummel-qr.png");
const svgPath = path.join(outDir, "band-und-bummel-qr.svg");
fs.writeFileSync(pngPath, PNG.sync.write(png));
fs.writeFileSync(svgPath, renderSvg(qr), "utf8");

// Selbstkontrolle: Der erzeugte PNG-Code muss trotz Logo lesbar bleiben.
const decoded = jsQR(new Uint8ClampedArray(png.data), png.width, png.height);
if (!decoded || decoded.data !== targetUrl) {
  throw new Error(
    `QR-Code mit Logo nicht lesbar (erwartet: ${targetUrl}, gelesen: ${decoded?.data ?? "nichts"})`
  );
}

console.log(`QR-Code mit Logo erzeugt für ${targetUrl} (${png.width} × ${png.height} px)`);
console.log(" - public/qr/band-und-bummel-qr.svg");
console.log(" - public/qr/band-und-bummel-qr.png");
