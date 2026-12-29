// Génère les icônes PNG de l'application (192, 512 et maskable 512) sans aucune dépendance.
// Dessin pixel par pixel (ciel du soir, soleil, porte de donjon, herse, torche) puis encodage PNG (zlib).
import { deflateSync } from 'node:zlib';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const OUT = join(dirname(fileURLToPath(import.meta.url)), '..', 'icons');

function crcTable() {
  const t = new Uint32Array(256);
  for (let n = 0; n < 256; n++) {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    t[n] = c >>> 0;
  }
  return t;
}
const CRC = crcTable();
function crc32(buf) {
  let c = 0xffffffff;
  for (let i = 0; i < buf.length; i++) c = CRC[(c ^ buf[i]) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length, 0);
  const td = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td), 0);
  return Buffer.concat([len, td, crc]);
}
function encodePNG(size, rgba) {
  const sig = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(size, 0); ihdr.writeUInt32BE(size, 4);
  ihdr[8] = 8; ihdr[9] = 6; ihdr[10] = 0; ihdr[11] = 0; ihdr[12] = 0;
  const stride = size * 4;
  const raw = Buffer.alloc((stride + 1) * size);
  for (let y = 0; y < size; y++) {
    raw[y * (stride + 1)] = 0;
    rgba.copy(raw, y * (stride + 1) + 1, y * stride, (y + 1) * stride);
  }
  return Buffer.concat([sig, chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw, { level: 9 })), chunk('IEND', Buffer.alloc(0))]);
}

const mix = (a, b, t) => a + (b - a) * t;
const hex = (h) => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
function grad(stops, t) {
  t = Math.max(0, Math.min(1, t));
  for (let i = 0; i < stops.length - 1; i++) {
    const [p0, c0] = stops[i], [p1, c1] = stops[i + 1];
    if (t <= p1) { const k = Math.max(0, (t - p0) / (p1 - p0 || 1)); return [mix(c0[0], c1[0], k), mix(c0[1], c1[1], k), mix(c0[2], c1[2], k)]; }
  }
  return stops[stops.length - 1][1];
}

// Renvoie la couleur [r,g,b,a] d'un point (x,y) en unités 0..64 (repère du dessin vectoriel).
function artwork(x, y) {
  // sol du donjon
  if (y >= 54) {
    if (y >= 56 && y < 59 && ((x >= 6 && x <= 22) || (x >= 42 && x <= 58))) return [74, 59, 46, 255];
    return [47, 38, 32, 255];
  }
  // ciel de fin de journée
  let col = grad([[0.30, hex('#1b2a5e')], [0.62, hex('#c8612c')], [0.85, hex('#ffb347')]], y / 54);
  // soleil
  if (Math.hypot(x - 49, y - 17) <= 6) col = hex('#ffe08a');
  // porte de donjon : arche de pierre
  const outer = (y >= 26 && x >= 10 && x <= 54) || (y < 26 && y >= 8 && ((x - 32) / 22) ** 2 + ((y - 26) / 18) ** 2 <= 1);
  if (outer) {
    // herse (barreaux) dessinée par-dessus la porte sombre
    const inner = (y >= 31 && x >= 19 && x <= 45) || (y < 31 && y >= 18 && ((x - 32) / 13) ** 2 + ((y - 31) / 13) ** 2 <= 1);
    if (inner) {
      const bar = (x >= 25 && x <= 27.4) || (x >= 31.2 && x <= 33.6) || (x >= 37.4 && x <= 39.8) || ((y >= 34 && y <= 36.4) || (y >= 44 && y <= 46.4)) && x >= 21 && x <= 43;
      return bar ? [91, 81, 72, 255] : [35, 22, 16, 255];
    }
    col = grad([[0.02, hex('#e3d3bd')], [0.1, hex('#b8a48d')], [0.18, hex('#7b6a5a')], [0.9, hex('#7b6a5a')]], (y - 6) / 54);
  }
  // torche à gauche
  if (x >= 12.6 && x <= 15.4 && y >= 30 && y <= 38) col = hex('#3a2414');
  const td = Math.hypot((x - 14) / 4.2, (y - 26) / 5.2);
  if (td <= 1) col = td < 0.55 ? hex('#ff7a1a') : hex('#ffd166');
  return [col[0], col[1], col[2], 255];
}

function render(size, maskable) {
  const rgba = Buffer.alloc(size * size * 4);
  const scale = maskable ? 0.78 : 1.0;       // zone de sécurité des icônes maskables
  const radius = maskable ? 0 : size * 0.235; // coins arrondis pour les icônes « any »
  for (let py = 0; py < size; py++) {
    for (let px = 0; px < size; px++) {
      // coordonnées dans le repère 64×64
      const cx = maskable ? (px / size - 0.5) / scale + 0.5 : px / size;
      const cy = maskable ? (py / size - 0.5) / scale + 0.5 : py / size;
      let r, g, b, a = 255;
      if (maskable) {
        // fond plein dégradé (pas de transparence) puis dessin centré
        const bg = grad([[0, hex('#1b2a5e')], [0.62, hex('#c8612c')], [1, hex('#ffb347')]], py / size);
        [r, g, b] = bg;
        if (cx >= 0 && cx <= 1 && cy >= 0 && cy <= 1) {
          const p = artwork(cx * 64, cy * 64);
          [r, g, b, a] = p;
        }
      } else {
        [r, g, b, a] = artwork(cx * 64, cy * 64);
        // coins arrondis
        const dx = Math.max(radius - px, px - (size - 1 - radius), 0);
        const dy = Math.max(radius - py, py - (size - 1 - radius), 0);
        if (dx * dx + dy * dy > radius * radius) a = 0;
      }
      const i = (py * size + px) * 4;
      rgba[i] = r | 0; rgba[i + 1] = g | 0; rgba[i + 2] = b | 0; rgba[i + 3] = a;
    }
  }
  return encodePNG(size, rgba);
}

mkdirSync(OUT, { recursive: true });
writeFileSync(join(OUT, 'icon-192.png'), render(192, false));
writeFileSync(join(OUT, 'icon-512.png'), render(512, false));
writeFileSync(join(OUT, 'icon-maskable-512.png'), render(512, true));
console.log('Icônes générées dans', OUT);
