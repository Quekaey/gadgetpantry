// Photo product pins for manual posting.
// Usage: node scripts/make-ready-pins.mjs "../Ready to Post/01 Coffee Station"
// Reads batch.json in that folder: { "eyebrow": "...", "pins": [{ "file", "id", "photo", "hook" }] }
// "photo" is a path relative to the batch folder; "id" is a product id in src/data/products.json.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve(process.argv[2] ?? '.');
const batch = JSON.parse(fs.readFileSync(path.join(dir, 'batch.json'), 'utf8'));
const products = JSON.parse(fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(products.map((p) => [p.id, p]));

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const plain = (s) => String(s).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').trim();
function wrap(text, max) {
  const out = []; let line = '';
  for (const w of plain(text).split(/\s+/)) {
    if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

for (const pin of batch.pins) {
  const p = byId[pin.id];
  if (!p) throw new Error(`Unknown product id: ${pin.id}`);
  const name = plain(p.pinName ?? p.name);
  let size = 82, max = 19;
  let lines = wrap(name, max);
  if (lines.length > 2) { size = 66; max = 24; lines = wrap(name, max); }
  const lh = size * 1.1;
  // Fit the cream panel to its content; the photo fills the rest.
  const contentH = 60 + lines.length * lh + 70 + 110;
  const panelTop = Math.round(1380 - contentH - 70);
  const photo = await sharp(path.join(dir, pin.photo)).rotate()
    .resize(1000, panelTop + 60, { fit: 'cover', position: pin.position ?? 'attention' }).toBuffer();
  const ey = panelTop + 85;
  const ty = ey + 30 + size * 0.85;
  const title = lines.map((l, i) => `<text x="500" y="${ty + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="#2b2620">${esc(l)}</text>`).join('');
  const hy = ty + (lines.length - 1) * lh + 62;
  const pillY = hy + 38;

  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500">
    <rect x="0" y="${panelTop}" width="1000" height="${1500 - panelTop}" rx="56" fill="#fbf7f0"/>
    <text x="500" y="${ey}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" fill="#c2502e" letter-spacing="6">${esc(pin.eyebrow ?? batch.eyebrow)}</text>
    ${title}
    <text x="500" y="${hy}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="40" fill="#6f665b">${esc(pin.hook)}</text>
    <rect x="310" y="${pillY}" width="380" height="70" rx="35" fill="#2b2620"/>
    <text x="500" y="${pillY + 46}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" fill="#fbf7f0" letter-spacing="2">SEE IT HERE  →</text>
    <rect y="1380" width="1000" height="120" fill="#c2502e"/>
    <text x="500" y="1455" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="36" fill="#fff" letter-spacing="4">THE GADGET PANTRY</text>
  </svg>`;

  await sharp({ create: { width: 1000, height: 1500, channels: 3, background: '#fbf7f0' } })
    .composite([{ input: photo, left: 0, top: 0 }, { input: Buffer.from(overlay), left: 0, top: 0 }])
    .png({ compressionLevel: 9 }).toFile(path.join(dir, pin.file));
  console.log('made', pin.file);
}
