// Makes TikTok photo-carousel slides (1080x1920) for a batch folder.
// Usage (from site/):  node scripts/make-tiktok-carousel.mjs "<out folder>" "<carousel.json>"
// carousel.json: { slides: [ { photos: ["path", ...] (1 or 4), crop?: {left,top,width,height},
//                  eyebrow, title: ["line", ...], sub } ] }  (photo paths are relative to the json file)
import sharp from 'sharp';
import fs from 'node:fs';
import path from 'node:path';

const [outDir, cfgPath] = process.argv.slice(2);
const cfg = JSON.parse(fs.readFileSync(cfgPath, 'utf8'));
const base = path.dirname(cfgPath);
fs.mkdirSync(outDir, { recursive: true });

const W = 1080, H = 1920, PHOTO_H = 1180, PANEL_TOP = 1120;
const INK = '#2b2620', MUTED = '#6f665b', ACCENT = '#c2502e', CREAM = '#fbf7f0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function photoBlock(s) {
  const src = (p) => path.resolve(base, p);
  if (s.photos.length === 1) {
    let img = sharp(src(s.photos[0]));
    if (s.crop) img = img.extract(s.crop);
    return img.resize(W, PHOTO_H, { fit: 'cover', position: s.position ?? 'attention' }).toBuffer();
  }
  const cw = W / 2, ch = PHOTO_H / 2, gap = 6;
  const tiles = await Promise.all(s.photos.map((p, i) => {
    let img = sharp(src(p));
    const c = s.crops?.[i];
    if (c) img = img.extract(c);
    return img.resize(cw - gap / 2, ch - gap / 2, { fit: 'cover', position: 'attention' }).toBuffer();
  }));
  return sharp({ create: { width: W, height: PHOTO_H, channels: 3, background: CREAM } })
    .composite(tiles.map((t, i) => ({ input: t, left: (i % 2) * (cw + gap / 2), top: Math.floor(i / 2) * (ch + gap / 2) })))
    .png().toBuffer();
}

for (const [i, s] of cfg.slides.entries()) {
  const big = s.title.length > 2 ? 78 : 88;
  const lh = big * 1.15;
  let y = PANEL_TOP + 120;
  let text = `<text x="540" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="6" fill="${ACCENT}">${esc(s.eyebrow)}</text>`;
  y += 40;
  for (const line of s.title) {
    y += lh;
    text += `<text x="540" y="${y}" text-anchor="middle" font-family="Georgia, serif" font-size="${big}" font-weight="700" fill="${INK}">${esc(line)}</text>`;
  }
  y += 75;
  text += `<text x="540" y="${y}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="46" fill="${MUTED}">${esc(s.sub)}</text>`;
  const svg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
    <rect x="0" y="${PANEL_TOP}" width="${W}" height="${H - PANEL_TOP}" rx="48" fill="${CREAM}"/>
    <rect x="0" y="${PANEL_TOP + 60}" width="${W}" height="${H - PANEL_TOP - 60}" fill="${CREAM}"/>
    ${text}
    <text x="540" y="${Math.max(1640, y + 90)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="5" fill="${ACCENT}">THE GADGET PANTRY</text>
  </svg>`;
  const file = path.join(outDir, `slide-${String(i + 1).padStart(2, '0')}.jpg`);
  await sharp({ create: { width: W, height: H, channels: 3, background: CREAM } })
    .composite([{ input: await photoBlock(s), left: 0, top: 0 }, { input: Buffer.from(svg), left: 0, top: 0 }])
    .jpeg({ quality: 90 }).toFile(file);
  console.log('made', path.basename(file));
}
