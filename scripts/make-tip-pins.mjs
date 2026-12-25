// Text "tip / cheat sheet" pins (1000x1500) in the brand style.
// Usage (from site/): node scripts/make-tip-pins.mjs "<folder with tips.json>"
// tips.json: { "eyebrow": "...", "pins": [{ "file", "photo", "position"?, "title": [lines], "hook", "rows": [{ "label", "text" }] }] }
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve(process.argv[2] ?? '.');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'tips.json'), 'utf8'));
const W = 1000, H = 1500, BAR = 120, BOTTOM = H - BAR;
const INK = '#2b2620', BODY = '#4a433b', MUTED = '#6f665b', ACCENT = '#c2502e', CREAM = '#fbf7f0', LINE = '#e8dccb';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function wrap(text, max) {
  const out = []; let line = '';
  for (const w of String(text).split(/\s+/)) {
    if ((line + ' ' + w).trim().length > max && line) { out.push(line); line = w; } else line = (line + ' ' + w).trim();
  }
  if (line) out.push(line);
  return out;
}

function layout(pin, k) {
  const t = Math.round(62 * k), lab = Math.round(31 * k), txt = Math.round(28 * k);
  const tLh = t * 1.12, lLh = lab * 1.3, xLh = txt * 1.38, gap = Math.round(20 * k);
  const rows = pin.rows.map((r) => ({
    label: wrap(r.label, Math.floor(48 / k)),
    text: r.text ? wrap(r.text, Math.floor(60 / k)) : [],
  }));
  const rowsH = rows.reduce((h, r) => h + r.label.length * lLh + r.text.length * xLh + gap * 2, 0);
  const contentH = 70 + pin.title.length * tLh + 64 + rowsH + 10;
  return { t, lab, txt, tLh, lLh, xLh, gap, rows, contentH };
}

for (const pin of cfg.pins) {
  let k = 1, L = layout(pin, k);
  while (BOTTOM - 40 - L.contentH < 300 && k > 0.7) { k -= 0.03; L = layout(pin, k); }
  const panelTop = Math.round(BOTTOM - 30 - L.contentH);
  const photo = await sharp(path.join(dir, pin.photo)).rotate()
    .resize(W, panelTop + 60, { fit: 'cover', position: pin.position ?? 'attention' }).toBuffer();

  let y = panelTop + 62;
  const parts = [];
  parts.push(`<text x="500" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" letter-spacing="5" fill="${ACCENT}">${esc(pin.eyebrow ?? cfg.eyebrow)}</text>`);
  y += 22;
  for (const l of pin.title) { y += L.tLh; parts.push(`<text x="500" y="${y - L.t * 0.2}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${L.t}" fill="${INK}">${esc(l)}</text>`); }
  y += 44;
  parts.push(`<text x="500" y="${y - 6}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="${Math.round(30 * k)}" fill="${MUTED}">${esc(pin.hook)}</text>`);
  y += 10;
  L.rows.forEach((r, i) => {
    y += L.gap;
    parts.push(`<line x1="80" x2="920" y1="${y - L.gap / 2 - 4}" y2="${y - L.gap / 2 - 4}" stroke="${LINE}" stroke-width="2"/>`);
    r.label.forEach((l, j) => {
      y += L.lLh;
      if (j === 0) parts.push(`<text x="80" y="${y - 6}" font-family="Arial, sans-serif" font-size="${L.lab}" fill="${ACCENT}">${pin.bullet ?? cfg.bullet ?? '&#9829;'}</text>`);
      parts.push(`<text x="${80 + L.lab * 1.15}" y="${y - 6}" font-family="Arial, sans-serif" font-weight="700" font-size="${L.lab}" fill="${INK}">${esc(l)}</text>`);
    });
    r.text.forEach((l) => { y += L.xLh; parts.push(`<text x="${80 + L.lab * 1.15}" y="${y - 8}" font-family="Arial, sans-serif" font-size="${L.txt}" fill="${BODY}">${esc(l)}</text>`); });
    y += L.gap;
  });

  const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <path d="M0 ${panelTop + 40} Q0 ${panelTop} 40 ${panelTop} H${W - 40} Q${W} ${panelTop} ${W} ${panelTop + 40} V${BOTTOM} H0 Z" fill="${CREAM}"/>
    ${parts.join('\n')}
    <rect x="0" y="${BOTTOM}" width="${W}" height="${BAR}" fill="${ACCENT}"/>
    <text x="500" y="${BOTTOM + 72}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="4" fill="#fff">THE GADGET PANTRY</text>
  </svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: CREAM } })
    .composite([{ input: photo, top: 0, left: 0 }, { input: Buffer.from(svg), top: 0, left: 0 }])
    .png().toFile(path.join(dir, pin.file));
  console.log(`made ${pin.file} (scale ${k.toFixed(2)}, photo ${panelTop}px)`);
}
