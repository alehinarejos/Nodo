import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { execFileSync } from 'node:child_process';

const SIZE = 1024;
const raw = Buffer.alloc(SIZE * (1 + SIZE * 4));

function insideRoundedRect(x, y, rx, ry, rw, rh, radius) {
  const cx = Math.max(rx + radius, Math.min(x, rx + rw - radius));
  const cy = Math.max(ry + radius, Math.min(y, ry + rh - radius));
  const dx = x - cx;
  const dy = y - cy;
  return Math.sqrt(dx * dx + dy * dy) - radius;
}

function distCircle(x, y, cx, cy, r) {
  return Math.hypot(x - cx, y - cy) - r;
}

function blend(dst, r, g, b, a) {
  const inv = 1 - a;
  dst[0] = Math.round(r * a + dst[0] * inv);
  dst[1] = Math.round(g * a + dst[1] * inv);
  dst[2] = Math.round(b * a + dst[2] * inv);
  dst[3] = Math.min(255, Math.round(a * 255 + dst[3] * inv));
}

function smoothAlpha(sdf) {
  if (sdf <= -1) return 1;
  if (sdf >= 1) return 0;
  return 0.5 - sdf * 0.5;
}

// Render 1024x1024 Apple-style dark squircle icon
for (let y = 0; y < SIZE; y++) {
  const rowOffset = y * (1 + SIZE * 4);
  raw[rowOffset] = 0; // PNG filter None

  for (let x = 0; x < SIZE; x++) {
    const px = [0, 0, 0, 0];

    // Outer macOS squircle padding (96px margin -> 832x832 squircle)
    const dOuter = insideRoundedRect(x, y, 80, 80, 864, 864, 196);
    if (dOuter < 1) {
      const aOuter = smoothAlpha(dOuter);
      const t = (x + y) / (2 * SIZE);
      const bgR = Math.round(26 * (1 - t) + 10 * t);
      const bgG = Math.round(26 * (1 - t) + 10 * t);
      const bgB = Math.round(34 * (1 - t) + 14 * t);
      blend(px, bgR, bgG, bgB, aOuter);

      // Subtle inner rim highlight
      const dInnerRim = Math.abs(dOuter + 6) - 2.5;
      if (dInnerRim < 1) {
        blend(px, 255, 255, 255, smoothAlpha(dInnerRim) * 0.12);
      }

      // 4 Apple category dots at top
      const dots = [
        [292, 290, 42, 255, 107, 53], // Orange Entrenos
        [438, 290, 42, 168, 85, 247], // Purple Lectura
        [584, 290, 42, 250, 204, 21], // Yellow Entretenimiento
        [730, 290, 42, 48, 209, 88]   // Green Tareas
      ];
      for (const [cx, cy, r, cr, cg, cb] of dots) {
        const dc = distCircle(x, y, cx, cy, r);
        if (dc < 1) blend(px, cr, cg, cb, smoothAlpha(dc));
      }

      // Center Rose/Coral schedule block pill
      const dBar1 = insideRoundedRect(x, y, 240, 430, 544, 138, 44);
      if (dBar1 < 1) {
        const gt = (x - 240) / 544;
        const rr = Math.round(255 * (1 - gt) + 225 * gt);
        const rg = Math.round(77 * (1 - gt) + 29 * gt);
        const rb = Math.round(120 * (1 - gt) + 72 * gt);
        blend(px, rr, rg, rb, smoothAlpha(dBar1));
      }

      // Bottom dark card + Green Hecho check circle
      const dBar2 = insideRoundedRect(x, y, 240, 624, 356, 132, 42);
      if (dBar2 < 1) {
        blend(px, 44, 44, 56, smoothAlpha(dBar2));
      }

      const dCheckCircle = distCircle(x, y, 712, 690, 68);
      if (dCheckCircle < 1) {
        blend(px, 48, 209, 88, smoothAlpha(dCheckCircle));
      }
    }

    const pOff = rowOffset + 1 + x * 4;
    raw[pOff] = px[0];
    raw[pOff + 1] = px[1];
    raw[pOff + 2] = px[2];
    raw[pOff + 3] = px[3];
  }
}

// CRC32 helper for PNG chunks
const crcTable = new Uint32Array(256);
for (let n = 0; n < 256; n++) {
  let c = n;
  for (let k = 0; k < 8; k++) {
    c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  }
  crcTable[n] = c >>> 0;
}

function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) {
    c = crcTable[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  }
  return (c ^ 0xffffffff) >>> 0;
}

function pngChunk(type, data) {
  const typeBuf = Buffer.from(type, 'ascii');
  const lenBuf = Buffer.alloc(4);
  lenBuf.writeUInt32BE(data.length, 0);
  const crcInput = Buffer.concat([typeBuf, data]);
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(crc32(crcInput), 0);
  return Buffer.concat([lenBuf, typeBuf, data, crcBuf]);
}

const ihdr = Buffer.alloc(13);
ihdr.writeUInt32BE(SIZE, 0);
ihdr.writeUInt32BE(SIZE, 4);
ihdr[8] = 8; // bit depth
ihdr[9] = 6; // RGBA
ihdr[10] = 0;
ihdr[11] = 0;
ihdr[12] = 0;

const compressed = zlib.deflateSync(raw, { level: 9 });
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', compressed),
  pngChunk('IEND', Buffer.alloc(0))
]);

const buildDir = path.resolve('build');
fs.rmSync(path.join(buildDir, 'icon.iconset'), { recursive: true, force: true });
fs.mkdirSync(buildDir, { recursive: true });
const pngPath = path.join(buildDir, 'icon.png');
fs.writeFileSync(pngPath, png);
console.log('Generated 1024x1024 native icon:', pngPath);

// Also generate full-bleed opaque 1024x1024 icon for iOS Xcode AppIcon
const iosRaw = Buffer.from(raw);
for (let y = 0; y < SIZE; y++) {
  const rowOffset = y * (1 + SIZE * 4);
  for (let x = 0; x < SIZE; x++) {
    const pOff = rowOffset + 1 + x * 4;
    const a = iosRaw[pOff + 3] / 255;
    iosRaw[pOff] = Math.round(iosRaw[pOff] * a + 12 * (1 - a));
    iosRaw[pOff + 1] = Math.round(iosRaw[pOff + 1] * a + 12 * (1 - a));
    iosRaw[pOff + 2] = Math.round(iosRaw[pOff + 2] * a + 16 * (1 - a));
    iosRaw[pOff + 3] = 255;
  }
}
const iosPng = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  pngChunk('IHDR', ihdr),
  pngChunk('IDAT', zlib.deflateSync(iosRaw, { level: 9 })),
  pngChunk('IEND', Buffer.alloc(0))
]);
const iosAssetPath = path.resolve(
  'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'
);
if (fs.existsSync(path.dirname(iosAssetPath))) {
  fs.writeFileSync(iosAssetPath, iosPng);
  console.log('Generated 1024x1024 iOS Xcode AppIcon:', iosAssetPath);
}

