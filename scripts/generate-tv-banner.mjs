// Erzeugt die Android-TV-Banner (160x90 bis 480x270) aus public/logo.png.
// Aufruf: npm run tv-banner:generate
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { PNG } from "pngjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");
const logoPath = path.join(root, "public", "logo.png");
const resDir = path.join(root, "android", "res");

const BANNERS = [
  ["mdpi", 160, 90],
  ["hdpi", 240, 135],
  ["xhdpi", 320, 180],
  ["xxhdpi", 480, 270],
];

const source = PNG.sync.read(fs.readFileSync(logoPath));

function contentBounds(png) {
  let minX = png.width;
  let minY = png.height;
  let maxX = -1;
  let maxY = -1;
  for (let y = 0; y < png.height; y++) {
    for (let x = 0; x < png.width; x++) {
      const alpha = png.data[(y * png.width + x) * 4 + 3];
      if (alpha > 12) {
        if (x < minX) minX = x;
        if (y < minY) minY = y;
        if (x > maxX) maxX = x;
        if (y > maxY) maxY = y;
      }
    }
  }
  return { x: minX, y: minY, width: maxX - minX + 1, height: maxY - minY + 1 };
}

function sample(png, x, y) {
  const clampedX = Math.max(0, Math.min(png.width - 1, x));
  const clampedY = Math.max(0, Math.min(png.height - 1, y));
  const i = (clampedY * png.width + clampedX) * 4;
  const alpha = png.data[i + 3] / 255;
  return [
    png.data[i] * alpha,
    png.data[i + 1] * alpha,
    png.data[i + 2] * alpha,
    alpha,
  ];
}

function scaleLogo(bounds, targetHeight) {
  const scale = targetHeight / bounds.height;
  const dw = Math.max(1, Math.round(bounds.width * scale));
  const dh = Math.max(1, Math.round(targetHeight));
  const out = new PNG({ width: dw, height: dh });
  for (let y = 0; y < dh; y++) {
    const sy = bounds.y + ((y + 0.5) / dh) * bounds.height - 0.5;
    const y0 = Math.floor(sy);
    const fy = sy - y0;
    for (let x = 0; x < dw; x++) {
      const sx = bounds.x + ((x + 0.5) / dw) * bounds.width - 0.5;
      const x0 = Math.floor(sx);
      const fx = sx - x0;
      const c00 = sample(source, x0, y0);
      const c10 = sample(source, x0 + 1, y0);
      const c01 = sample(source, x0, y0 + 1);
      const c11 = sample(source, x0 + 1, y0 + 1);
      const channels = [0, 0, 0, 0];
      for (let c = 0; c < 4; c++) {
        const top = c00[c] * (1 - fx) + c10[c] * fx;
        const bottom = c01[c] * (1 - fx) + c11[c] * fx;
        channels[c] = top * (1 - fy) + bottom * fy;
      }
      const a = channels[3];
      const i = (y * dw + x) * 4;
      if (a > 0.0001) {
        out.data[i] = Math.round(channels[0] / a);
        out.data[i + 1] = Math.round(channels[1] / a);
        out.data[i + 2] = Math.round(channels[2] / a);
        out.data[i + 3] = Math.round(Math.min(1, a) * 255);
      } else {
        out.data[i] = 0;
        out.data[i + 1] = 0;
        out.data[i + 2] = 0;
        out.data[i + 3] = 0;
      }
    }
  }
  return out;
}

const bounds = contentBounds(source);

for (const [density, width, height] of BANNERS) {
  const banner = new PNG({ width, height });
  for (let y = 0; y < height; y++) {
    const t = y / Math.max(1, height - 1);
    const r = Math.round(18 - 10 * t);
    const g = Math.round(32 - 18 * t);
    const b = Math.round(46 - 22 * t);
    for (let x = 0; x < width; x++) {
      const i = (y * width + x) * 4;
      banner.data[i] = r;
      banner.data[i + 1] = g;
      banner.data[i + 2] = b;
      banner.data[i + 3] = 255;
    }
  }

  const logoHeight = Math.round(height * 0.94);
  const scaled = scaleLogo(bounds, logoHeight);
  const offsetX = Math.round((width - scaled.width) / 2);
  const offsetY = Math.round((height - scaled.height) / 2);
  for (let y = 0; y < scaled.height; y++) {
    for (let x = 0; x < scaled.width; x++) {
      const si = (y * scaled.width + x) * 4;
      const a = scaled.data[si + 3] / 255;
      if (a <= 0) continue;
      const dx = offsetX + x;
      const dy = offsetY + y;
      if (dx < 0 || dy < 0 || dx >= width || dy >= height) continue;
      const di = (dy * width + dx) * 4;
      banner.data[di] = Math.round(scaled.data[si] * a + banner.data[di] * (1 - a));
      banner.data[di + 1] = Math.round(scaled.data[si + 1] * a + banner.data[di + 1] * (1 - a));
      banner.data[di + 2] = Math.round(scaled.data[si + 2] * a + banner.data[di + 2] * (1 - a));
      banner.data[di + 3] = 255;
    }
  }

  const dir = path.join(resDir, `drawable-${density}`);
  fs.mkdirSync(dir, { recursive: true });
  const target = path.join(dir, "tv_banner.png");
  fs.writeFileSync(target, PNG.sync.write(banner));
  console.log(`${path.relative(root, target)} (${width}x${height})`);
}
