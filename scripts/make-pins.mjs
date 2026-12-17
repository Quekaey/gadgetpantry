// Generates Pinterest pin images (1000x1500) + a bulk-upload CSV.
//   npm run pins
// Output:
//   public/pins/<post>.png           -> pin for each guide (links to your site)
//   public/pins/products/<id>.png    -> pin for each product (links to Amazon with your tag)
//   pins/pinterest-bulk.csv          -> import via Pinterest > Create > "Create pins in bulk"
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import { parse } from 'yaml';
import { SITE, CATEGORIES, amazonUrl } from '../src/config.ts';

const root = path.resolve(import.meta.dirname, '..');
const postsDir = path.join(root, 'src/content/posts');
const outPosts = path.join(root, 'public/pins');
const outProducts = path.join(outPosts, 'products');
fs.mkdirSync(outProducts, { recursive: true });
fs.mkdirSync(path.join(root, 'pins'), { recursive: true });

const products = JSON.parse(fs.readFileSync(path.join(root, 'src/data/products.json'), 'utf8'));
const byId = Object.fromEntries(products.map((p) => [p.id, p]));
const catName = (slug) => CATEGORIES.find((c) => c.slug === slug)?.name ?? slug;
const boardFor = (item) => item.board ?? CATEGORIES.find((c) => c.slug === item.category)?.board ?? catName(item.category);
const domain = SITE.url.replace(/^https?:\/\//, '').replace(/\/$/, '');

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
// Remove emoji/pictographs (most SVG renderers can't draw them).
const plain = (s) => String(s).replace(/[\p{Extended_Pictographic}\u{FE0F}\u{200D}]/gu, '').trim();

function wrap(text, maxChars) {
  const lines = [];
  let line = '';
  for (const word of plain(text).split(/\s+/)) {
    if ((line + ' ' + word).trim().length > maxChars && line) { lines.push(line); line = word; }
    else line = (line + ' ' + word).trim();
  }
  if (line) lines.push(line);
  return lines;
}

function titleBlock(text, { y, size, maxChars, color = '#2b2620' }) {
  const lines = wrap(text, maxChars);
  const lh = size * 1.12;
  const svg = lines.map((l, i) =>
    `<text x="500" y="${y + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="${color}">${esc(l)}</text>`).join('');
  return { svg, height: lines.length * lh };
}

const frame = (inner, footer) => `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500" viewBox="0 0 1000 1500">
  <rect width="1000" height="1500" fill="#fbf7f0"/>
  <circle cx="930" cy="90" r="210" fill="#f5e1cf"/>
  <circle cx="60" cy="1290" r="240" fill="#e7eddf"/>
  ${inner}
  <rect y="1360" width="1000" height="140" fill="#c2502e"/>
  <text x="500" y="1445" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="40" fill="#fff" letter-spacing="2">${esc(footer)}</text>
</svg>`;

async function render(svg, file) {
  await sharp(Buffer.from(svg)).png({ compressionLevel: 9 }).toFile(file);
}

function postPin(post) {
  const items = post.products.map((id) => byId[id]).filter(Boolean);
  const eyebrow = `${items.length} TOP PICKS`;
  const t = titleBlock(post.pinTitle || post.title, { y: 300, size: 92, maxChars: 17 });
  let y = 300 + t.height + 30;
  const shown = items.slice(0, Math.min(6, items.length));
  const cardTop = y;
  const rowH = 72;
  const cardH = shown.length * rowH + 50;
  const rows = shown.map((p, i) => {
    const ry = cardTop + 60 + i * rowH;
    const nm = plain(p.pinName ?? p.name);
    const name = nm.length > 32 ? nm.slice(0, 31) + '…' : nm;
    return `<circle cx="150" cy="${ry - 12}" r="24" fill="#c2502e"/>
      <text x="150" y="${ry - 2}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="26" fill="#fff">${i + 1}</text>
      <text x="195" y="${ry}" font-family="Arial, sans-serif" font-size="36" fill="#2b2620">${esc(name)}</text>`;
  }).join('');
  const more = items.length > shown.length
    ? `<text x="500" y="${cardTop + cardH + 60}" text-anchor="middle" font-family="Arial, sans-serif" font-style="italic" font-size="34" fill="#6f665b">+ ${items.length - shown.length} more ideas inside</text>` : '';
  const inner = `
    <text x="500" y="190" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" fill="#c2502e" letter-spacing="6">${eyebrow}</text>
    ${t.svg}
    <rect x="90" y="${cardTop}" width="820" height="${cardH}" rx="28" fill="#fff"/>
    ${rows}${more}`;
  return frame(inner, domain.toUpperCase());
}

function productPin(p) {
  const t = titleBlock(p.pinName ?? p.name, { y: 640, size: 88, maxChars: 18 });
  const blurb = wrap(p.blurb, 38).slice(0, 4);
  const by = 640 + t.height + 40;
  const blurbSvg = blurb.map((l, i) => `<text x="500" y="${by + i * 50}" text-anchor="middle" font-family="Arial, sans-serif" font-size="38" fill="#6f665b">${esc(l)}</text>`).join('');
  const badge = p.badge ? `<rect x="350" y="${by + blurb.length * 50 + 30}" width="300" height="64" rx="32" fill="#e7eddf"/>
    <text x="500" y="${by + blurb.length * 50 + 73}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" fill="#46553a">${esc(p.badge.toUpperCase())}</text>` : '';
  const inner = `
    <text x="500" y="230" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="36" fill="#c2502e" letter-spacing="6">${esc(catName(p.category).toUpperCase())}</text>
    <text x="500" y="330" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="44" fill="#2b2620" letter-spacing="3">KITCHEN FIND</text>
    <rect x="300" y="380" width="400" height="6" rx="3" fill="#c2502e"/>
    ${t.svg}${blurbSvg}${badge}`;
  return frame(inner, 'TAP TO SEE IT  →');
}

// Photo pin: stock photo on top, cream title panel below.
async function photoPin(post, file) {
  const items = post.products.map((id) => byId[id]).filter(Boolean);
  const photo = await sharp(path.join(root, 'public', post.photo)).rotate()
    .resize(1000, 900, { fit: 'cover', position: 'attention' }).toBuffer();
  let t = titleBlock(post.pinTitle || post.title, { y: 990, size: 86, maxChars: 18 });
  if (wrap(post.pinTitle || post.title, 18).length > 2) t = titleBlock(post.pinTitle || post.title, { y: 975, size: 66, maxChars: 24 });
  const pillY = 990 + t.height + 10;
  const overlay = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500">
    <rect x="0" y="790" width="1000" height="710" rx="56" fill="#fbf7f0"/>
    <rect x="0" y="1200" width="1000" height="300" fill="#fbf7f0"/>
    <text x="500" y="885" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="32" fill="#c2502e" letter-spacing="6">${items.length} TOP PICKS</text>
    ${t.svg}
    <rect x="300" y="${pillY}" width="400" height="70" rx="35" fill="#2b2620"/>
    <text x="500" y="${pillY + 46}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" fill="#fbf7f0" letter-spacing="2">SEE THE LIST  →</text>
    <rect y="1360" width="1000" height="140" fill="#c2502e"/>
    <text x="500" y="1445" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="40" fill="#fff" letter-spacing="2">${esc(domain.toUpperCase())}</text>
  </svg>`;
  await sharp({ create: { width: 1000, height: 1500, channels: 3, background: '#fbf7f0' } })
    .composite([{ input: photo, left: 0, top: 0 }, { input: Buffer.from(overlay), left: 0, top: 0 }])
    .png({ compressionLevel: 9 }).toFile(file);
}

// ---- CSV (Pinterest bulk create format) ----
const csvRows = [['Title', 'Media URL', 'Pinterest board', 'Thumbnail', 'Description', 'Link', 'Publish date', 'Keywords']];
const csv = (v) => `"${String(v ?? '').replace(/"/g, '""')}"`;
const media = (rel) => `${SITE.url.replace(/\/$/, '')}/${rel}`;

const postFiles = fs.readdirSync(postsDir).filter((f) => f.endsWith('.md'));
for (const f of postFiles) {
  const slug = f.replace(/\.md$/, '');
  const fm = parse(fs.readFileSync(path.join(postsDir, f), 'utf8').split(/^---\s*$/m)[1]);
  const link = `${SITE.url.replace(/\/$/, '')}/posts/${slug}/`;
  // <slug>.png = main pin (photo version when the guide has a photo), <slug>-list.png = text list version
  if (fm.photo) {
    await photoPin(fm, path.join(outPosts, `${slug}.png`));
    await render(postPin(fm), path.join(outPosts, `${slug}-list.png`));
  } else {
    await render(postPin(fm), path.join(outPosts, `${slug}.png`));
  }
  csvRows.push([fm.title.slice(0, 100), media(`pins/${slug}.png`), boardFor(fm), '',
    `${fm.description} #affiliate`, link, '', catName(fm.category)]);
  if (fm.photo) csvRows.push([(fm.pinTitle || fm.title).slice(0, 100), media(`pins/${slug}-list.png`), boardFor(fm), '',
    `${fm.description} #affiliate`, link, '', catName(fm.category)]);
  console.log('post pin   ', slug);
}
for (const p of products) {
  await render(productPin(p), path.join(outProducts, `${p.id}.png`));
  csvRows.push([plain(p.name).slice(0, 100), media(`pins/products/${p.id}.png`), boardFor(p), '',
    `${p.blurb} #affiliate #ad`, amazonUrl(p), '', catName(p.category)]);
}
console.log('product pins', products.length);
fs.writeFileSync(path.join(root, 'pins/pinterest-bulk.csv'), csvRows.map((r) => r.map(csv).join(',')).join('\n') + '\n');
console.log('CSV written: pins/pinterest-bulk.csv');
