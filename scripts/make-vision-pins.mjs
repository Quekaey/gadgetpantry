// "Vision board" pins (1000x1500): full-bleed photo, a "2027 VISION BOARD" pill, and a short goal on a cream panel.
// Usage (from site/): node scripts/make-vision-pins.mjs "<folder with vision.json>"
// vision.json: { "pill": "2027 VISION BOARD", "pins": [{ "file", "photo", "position"?, "title": [lines], "sub" }] }
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const dir = path.resolve(process.argv[2] ?? '.');
const cfg = JSON.parse(fs.readFileSync(path.join(dir, 'vision.json'), 'utf8'));
const W = 1000, H = 1500, BAR = 110;
const INK = '#2b2620', MUTED = '#6f665b', ACCENT = '#c2502e', CREAM = '#fbf7f0';
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

for (const pin of cfg.pins) {
  const size = pin.title.length > 1 ? 70 : 78;
  const panelH = 70 + pin.title.length * size * 1.12 + 70;
  const panelTop = Math.round(H - BAR - panelH);
  const photo = await sharp(path.join(dir, pin.photo)).rotate()
    .resize(W, panelTop + 50, { fit: 'cover', position: pin.position ?? 'attention' }).toBuffer();
  const pill = pin.pill ?? cfg.pill ?? '2027 VISION BOARD';
  const pillW = pill.length * 17 + 70;
  let y = panelTop + 48;
  const lines = pin.title.map((l) => { y += size * 1.12; return `<text x="500" y="${y - size * 0.22}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="${INK}">${esc(l)}</text>`; }).join('');
  y += 46;
  const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="${500 - pillW / 2}" y="56" width="${pillW}" height="58" rx="29" fill="${CREAM}" fill-opacity=".94"/>
    <text x="500" y="94" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" letter-spacing="5" fill="${ACCENT}">${esc(pill)}</text>
    <path d="M0 ${panelTop + 40} Q0 ${panelTop} 40 ${panelTop} H${W - 40} Q${W} ${panelTop} ${W} ${panelTop + 40} V${H - BAR} H0 Z" fill="${CREAM}"/>
    ${lines}
    <text x="500" y="${y}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="32" fill="${MUTED}">${esc(pin.sub)}</text>
    <rect x="0" y="${H - BAR}" width="${W}" height="${BAR}" fill="${ACCENT}"/>
    <text x="500" y="${H - BAR + 67}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="32" letter-spacing="4" fill="#fff">THE GADGET PANTRY</text>
  </svg>`;
  await sharp({ create: { width: W, height: H, channels: 3, background: CREAM } })
    .composite([{ input: photo, top: 0, left: 0 }, { input: Buffer.from(svg), top: 0, left: 0 }])
    .png().toFile(path.join(dir, pin.file));
  console.log(`made ${pin.file}`);
}
