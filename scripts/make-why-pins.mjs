// "Why It's Worth It" text-only product pins (1000x1500): product name, 2 facts, "Available on Amazon" label (not a fake button: on Pinterest only the Visit button is clickable).
// Usage: node scripts/make-why-pins.mjs "../Ready to Post/19 Why It's Worth It/Fridge Organization"
// Reads why.json in that folder: { "board": "...", "pins": [{ "file", "id", "facts": ["...", "..."], "title"? }] }
// Facts must come from the product listing. No prices and no claims we can't back up.
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve(process.argv[2] ?? '.');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'why.json'), 'utf8'));
const products = JSON.parse(fs.readFileSync(new URL('../src/data/products.json', import.meta.url), 'utf8'));
const byId = Object.fromEntries(products.map((p) => [p.id, p]));

const W = 1000, H = 1500;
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

for (const pin of cfg.pins) {
  const p = byId[pin.id];
  if (!p && !pin.title) throw new Error(`Unknown product id: ${pin.id} (add a "title" for products not on the site)`);
  if (!pin.facts || pin.facts.length < 1 || pin.facts.length > 2) throw new Error(`${pin.id}: give 1 or 2 facts`);
  let size = 104, max = 15;
  let lines = wrap(pin.title ?? p?.pinName ?? p?.name, max);
  if (lines.length > 3) { size = 80; max = 19; lines = wrap(pin.title ?? p?.pinName ?? p?.name, max); }
  const lh = size * 1.08;

  // Fact cards: each fact wraps to at most 2 lines.
  const facts = pin.facts.map((f) => wrap(f, 30));
  const cardH = facts.map((l) => 70 + l.length * 50);
  const blockH = 50 + lines.length * lh + 60 + cardH.reduce((a, b) => a + b, 0) + (facts.length - 1) * 28 + 70 + 92;
  const top = Math.round(760 - blockH / 2);

  const labelY = top;
  const ty = labelY + 40 + size * 0.85;
  const title = lines.map((l, i) => `<text x="500" y="${ty + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="#2b2620">${esc(l)}</text>`).join('');
  let cy = ty + (lines.length - 1) * lh + 70;
  let cards = '';
  facts.forEach((fl, i) => {
    const h = cardH[i];
    cards += `<rect x="110" y="${cy}" width="780" height="${h}" rx="28" fill="#ffffff" stroke="#eadfd2" stroke-width="2"/>
      <circle cx="175" cy="${cy + h / 2}" r="30" fill="#c2502e"/>
      <path d="M160 ${cy + h / 2} l11 11 l21 -23" fill="none" stroke="#fff" stroke-width="7" stroke-linecap="round" stroke-linejoin="round"/>`;
    const textTop = cy + h / 2 - ((fl.length - 1) * 50) / 2 + 14;
    cards += fl.map((l, j) => `<text x="235" y="${textTop + j * 50}" font-family="Arial, sans-serif" font-size="40" fill="#2b2620">${esc(l)}</text>`).join('');
    cy += h + 28;
  });
  const pillY = cy - 28 + 70;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
    <rect width="${W}" height="${H}" fill="#fbf7f0"/>
    <circle cx="70" cy="110" r="230" fill="#f3e6da"/>
    <circle cx="960" cy="1230" r="250" fill="#f3e6da"/>
    <text x="500" y="${labelY}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="32" fill="#c2502e" letter-spacing="7">WHY IT'S WORTH IT</text>
    ${title}
    ${cards}
    <line x1="230" y1="${pillY + 8}" x2="470" y2="${pillY + 8}" stroke="#e2b9a6" stroke-width="3" stroke-linecap="round"/>
    <line x1="530" y1="${pillY + 8}" x2="770" y2="${pillY + 8}" stroke="#e2b9a6" stroke-width="3" stroke-linecap="round"/>
    <rect x="490" y="${pillY - 2}" width="20" height="20" transform="rotate(45 500 ${pillY + 8})" fill="#c2502e"/>
    <text x="500" y="${pillY + 76}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="42" fill="#c2502e" letter-spacing="6">AVAILABLE ON AMAZON</text>
    <text x="500" y="${pillY + 134}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="38" fill="#6f665b">Tap “Visit” to see photos and reviews</text>
    <rect y="1380" width="${W}" height="120" fill="#c2502e"/>
    <text x="500" y="1455" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="36" fill="#fff" letter-spacing="4">THE GADGET PANTRY</text>
  </svg>`;
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(path.join(dir, pin.file));
  console.log('made', pin.file);
}
