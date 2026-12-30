// Text-only cover cards (1080x1920) for video pins of products with no matching photo.
// Usage: node scripts/make-cover-cards.mjs "../Ready to Post/18 Fridge Organization"
// Reads covers.json in that folder: { "eyebrow": "...", "covers": [{ "file", "id", "hook", "eyebrow"?, "title"? }] }
// Writes into <folder>/covers/. All text sits inside the centre 2:3 area, so Pinterest's feed crop keeps it.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve(process.argv[2] ?? '.');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'covers.json'), 'utf8'));
const products = JSON.parse(fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(products.map((p) => [p.id, p]));
const outDir = path.join(dir, 'covers');
fs.mkdirSync(outDir, { recursive: true });

const W = 1080, H = 1920;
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

for (const c of cfg.covers) {
  const p = byId[c.id];
  if (!p) throw new Error(`Unknown product id: ${c.id}`);
  let size = 118, max = 14;
  let lines = wrap(c.title ?? p.pinName ?? p.name, max);
  if (lines.length > 3) { size = 96; max = 18; lines = wrap(c.title ?? p.pinName ?? p.name, max); }
  const lh = size * 1.08;
  const hookLines = wrap(c.hook, 26);
  const blockH = 60 + lines.length * lh + 40 + hookLines.length * 62 + 60 + 90;
  let y = Math.round(1120 - blockH / 2);           // centre of the text block sits a little below the middle
  const ey = y;
  const ty = ey + 50 + size * 0.85;
  const title = lines.map((l, i) => `<text x="540" y="${ty + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="#2b2620">${esc(l)}</text>`).join('');
  const hy = ty + (lines.length - 1) * lh + 95;
  const hook = hookLines.map((l, i) => `<text x="540" y="${hy + i * 62}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="50" fill="#6f665b">${esc(l)}</text>`).join('');
  const pillY = hy + (hookLines.length - 1) * 62 + 60;

  // Simple generic fridge line drawing (not a product look-alike) as decoration above the text.
  const fx = 430, fy = Math.max(230, ey - 520), fw = 220, fh = 400;
  const fridge = `
    <g fill="none" stroke="#c2502e" stroke-width="10" stroke-linecap="round" opacity="0.85">
      <rect x="${fx}" y="${fy}" width="${fw}" height="${fh}" rx="34"/>
      <line x1="${fx}" y1="${fy + 140}" x2="${fx + fw}" y2="${fy + 140}"/>
      <line x1="${fx + 40}" y1="${fy + 50}" x2="${fx + 40}" y2="${fy + 105}"/>
      <line x1="${fx + 40}" y1="${fy + 180}" x2="${fx + 40}" y2="${fy + 270}"/>
    </g>
    <circle cx="${fx - 70}" cy="${fy + 90}" r="14" fill="#e7b9a6"/>
    <circle cx="${fx + fw + 80}" cy="${fy + 60}" r="22" fill="#e7b9a6"/>
    <circle cx="${fx + fw + 55}" cy="${fy + 300}" r="11" fill="#c2502e" opacity="0.5"/>`;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#fbf7f0"/>
    <circle cx="80" cy="140" r="260" fill="#f3e6da"/>
    <circle cx="1020" cy="1700" r="300" fill="#f3e6da"/>
    ${fridge}
    <text x="540" y="${ey}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="36" fill="#c2502e" letter-spacing="7">${esc(c.eyebrow ?? cfg.eyebrow)}</text>
    ${title}
    ${hook}
    <rect x="320" y="${pillY}" width="440" height="84" rx="42" fill="#2b2620"/>
    <text x="540" y="${pillY + 55}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="#fbf7f0" letter-spacing="2">SEE IT HERE  →</text>
    <rect y="1690" width="${W}" height="2" fill="#e7d9cb"/>
    <text x="540" y="1760" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="38" fill="#c2502e" letter-spacing="6">THE GADGET PANTRY</text>
  </svg>`;

  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(outDir, c.file));
  console.log('made', c.file);
}
