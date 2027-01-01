// Renders the free printables from src/data/freebies.mjs:
//   public/free/<slug>.pdf          print-ready PDF (US Letter)
//   public/free/<slug>-preview.jpg  page 1 preview for the website
//   public/free/pins/<slug>.png     1000x1500 Pinterest pin
// Needs Google Chrome installed locally (not run on Vercel - commit the output).
// Run from site/:  node scripts/make-freebies.mjs [slug]
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';
import sharp from 'sharp';
import { FREEBIES } from '../src/data/freebies.mjs';

const CHROME = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe', '/usr/bin/google-chrome']
  .find((p) => fs.existsSync(p));
if (!CHROME) throw new Error('Chrome not found');

const OUT = 'public/free';
fs.mkdirSync(`${OUT}/pins`, { recursive: true });
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'freebies-'));
const only = process.argv[2];

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

const CSS = `
@page { size: letter; margin: 0; }
* { box-sizing: border-box; }
html, body { margin: 0; }
body { font-family: 'Segoe UI', Arial, sans-serif; color: #2b2620; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.page { width: 8.5in; height: 11in; padding: .45in .5in .4in; position: relative; page-break-after: always; overflow: hidden; background: #fff; }
.page:last-child { page-break-after: auto; }
.brand { font-size: 9.5pt; letter-spacing: .25em; font-weight: 700; color: var(--c); text-align: center; margin: 0; }
h1 { font-family: Georgia, serif; font-size: 27pt; margin: 2pt 0 0; text-align: center; color: #2b2620; }
.sub { text-align: center; color: #6f665b; font-size: 10pt; margin: 0 0 10pt; }
.rule { width: 70px; height: 3px; background: var(--c); margin: 5pt auto 8pt; border-radius: 2px; }
.foot { position: absolute; left: .5in; right: .5in; bottom: .28in; text-align: center; font-size: 8pt; color: #8a8174; }
table { width: 100%; border-collapse: collapse; font-size: 10pt; }
th { background: var(--c); color: #fff; text-align: left; padding: 5pt 8pt; font-size: 9pt; letter-spacing: .05em; text-transform: uppercase; }
td { padding: 3pt 8pt; border-bottom: 1px solid #ece4d6; }
tr.group td { background: #f5efe5; font-weight: 700; font-family: Georgia, serif; font-size: 10pt; color: var(--c); padding: 2.5pt 8pt; }
td.num { text-align: center; white-space: nowrap; font-weight: 600; }
th.num { text-align: center; }
.note { font-size: 8.5pt; color: #6f665b; margin: 8pt 0 0; }
h2 { font-family: Georgia, serif; font-size: 14pt; margin: 10pt 0 5pt; color: var(--c); }
.cols { display: grid; grid-template-columns: 1fr 1fr; gap: 18pt 26pt; }
.box { border: 1.5px solid #ece4d6; border-radius: 12pt; padding: 10pt 14pt 8pt; }
.box h2 { margin: 0 0 6pt; }
.box ul { list-style: none; padding: 0; margin: 0; }
.box li { display: flex; gap: 9pt; align-items: flex-start; padding: 4.5pt 0; font-size: 10.5pt; border-bottom: 1px dashed #ece4d6; }
.box li:last-child { border-bottom: 0; }
.box li::before { content: ''; flex: 0 0 11pt; height: 11pt; border: 1.6px solid var(--c); border-radius: 3pt; margin-top: 1.5pt; }
.labels { display: grid; grid-template-columns: repeat(3, 2.45in); grid-auto-rows: 1.06in; gap: .13in .175in; justify-content: center; }
.label { border: 1.5px solid var(--c); border-radius: 12pt; display: flex; flex-direction: column; align-items: center; justify-content: center; position: relative; background: #fff; }
.label::before { content: ''; position: absolute; inset: 4pt; border: 1px solid var(--c); opacity: .3; border-radius: 9pt; }
.label span { font-family: Georgia, serif; font-size: 15pt; color: #2b2620; text-align: center; line-height: 1.1; padding: 0 10pt; }
.label i { display: block; width: 26pt; height: 1.5px; background: var(--c); opacity: .6; margin-top: 6pt; }
.label.blank i { width: 60%; margin-top: 22pt; opacity: .35; }
.tips { margin-top: 12pt; display: grid; grid-template-columns: 1fr 1fr; gap: 4pt 20pt; font-size: 9pt; color: #6f665b; }
.tips p { margin: 0; }
.af td { padding: 2.2pt 8pt; }
.page.fit .foot { bottom: .22in; }
.plan { table-layout: fixed; }
.plan th { text-align: center; }
.plan th:first-child { width: 1.05in; }
.plan td { height: .7in; border: 1px solid #e3d9c8; vertical-align: top; }
.plan td.day { font-family: Georgia, serif; font-weight: 700; color: var(--c); font-size: 11pt; vertical-align: middle; background: #f8f3ea; }
.lines div { border-bottom: 1px solid #e3d9c8; height: 18pt; }
.groc { display: grid; grid-template-columns: repeat(5, 1fr); gap: 0 10pt; }
.bingo { display: grid; grid-template-columns: repeat(5, 1fr); gap: 6pt; margin-top: 4pt; }
.bingo .hd { font-family: Georgia, serif; font-weight: 700; font-size: 26pt; color: var(--c); text-align: center; line-height: 1; padding-bottom: 2pt; }
.bingo .sq { height: 1.38in; border: 1.6px solid var(--c); border-radius: 10pt; display: flex; align-items: center; justify-content: center; text-align: center; padding: 6pt 7pt; font-size: 11pt; line-height: 1.25; font-weight: 600; color: #2b2620; position: relative; }
.bingo .sq::after { content: "date: ______"; position: absolute; bottom: 5pt; left: 0; right: 0; font-size: 6.5pt; font-weight: 400; color: #b0a594; letter-spacing: .03em; }
.bingo .free { background: var(--c); color: #fbf7f0; flex-direction: column; }
.bingo .free::after { content: none; }
.bingo .free b { font-family: Georgia, serif; font-size: 25pt; line-height: 1; }
.bingo .free span { font-size: 8.5pt; letter-spacing: .14em; text-transform: uppercase; margin-top: 4pt; }
.groc h3 { font-size: 8.5pt; letter-spacing: .08em; text-transform: uppercase; color: var(--c); margin: 0 0 2pt; }
`;

const FOOT = 'Free printable from The Gadget Pantry · gadgetpantry.vercel.app · For personal use only';
const head = (f, sub) => `<p class="brand">THE GADGET PANTRY</p><h1>${esc(f.short)}</h1><div class="rule"></div>${sub ? `<p class="sub">${esc(sub)}</p>` : ''}`;
const table = (t, numFrom = 1) => `<table><tr>${t.columns.map((c, i) => `<th${i >= numFrom ? ' class="num"' : ''}>${esc(c)}</th>`).join('')}</tr>
${t.rows.map((r) => `<tr>${r.map((c, i) => `<td${i >= numFrom ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')}</table>`;
const page = (inner) => `<section class="page">${inner}<p class="foot">${FOOT}</p></section>`;

function body(f) {
  if (f.slug === 'pantry-labels') {
    const all = [...f.labels, ...Array(72 - f.labels.length).fill('')];
    const pages = [];
    for (let i = 0; i < all.length; i += 24) {
      const cells = all.slice(i, i + 24).map((l) => l
        ? `<div class="label"><span>${esc(l)}</span><i></i></div>`
        : `<div class="label blank"><i></i></div>`).join('');
      pages.push(page(`<p class="brand" style="margin-bottom:10pt">THE GADGET PANTRY · PANTRY LABELS · PAGE ${i / 24 + 1} OF 3</p><div class="labels">${cells}</div>`));
    }
    return pages.join('');
  }
  if (f.slug === 'air-fryer-cooking-times') {
    const rows = f.groups.map((g) => `<tr class="group"><td colspan="5">${esc(g.name)}</td></tr>` +
      g.rows.map((r) => `<tr>${r.map((c, i) => `<td${i >= 1 && i <= 3 ? ' class="num"' : ''}>${esc(c)}</td>`).join('')}</tr>`).join('')).join('');
    return page(`${head(f, 'Preheat, cook in a single layer, and shake or flip halfway through.')}
      <table class="af" style="font-size:9.4pt"><tr>${f.columns.map((c, i) => `<th${i >= 1 && i <= 3 ? ' class="num"' : ''}>${esc(c)}</th>`).join('')}</tr>${rows}</table>
      <p class="note">${esc(f.note)}</p>`);
  }
  if (f.slug === 'kitchen-cleaning-checklist') {
    return page(`${head(f, 'Tick off as you go. Ten minutes a day keeps the kitchen under control.')}
      <div class="cols">${f.lists.map((l) => `<div class="box"><h2>${esc(l.name)}</h2><ul>${l.items.map((i) => `<li>${esc(i)}</li>`).join('')}</ul></div>`).join('')}</div>
      <div class="tips">${f.tips.slice(0, 4).map((t) => `<p>• ${esc(t)}</p>`).join('')}</div>`);
  }
  if (f.slug === 'baking-conversion-chart') {
    return page(`${head(f, 'Cups to grams, spoon measurements and oven temperatures.')}
      <h2 style="margin-top:0">Cups to grams</h2>${table(f.weights)}
      <div class="cols" style="gap:0 22pt">
        <div><h2>Cups & spoons</h2>${table(f.volumes)}</div>
        <div><h2>Oven temperatures</h2>${table(f.oven, 0)}</div>
      </div>
      <p class="note">${esc(f.note)} For flour, spoon into the cup and level off.</p>`);
  }
  if (f.swaps) {
    const rows = f.swaps.map((g) => `<tr class="group"><td colspan="2">${esc(g.name)}</td></tr>` +
      g.rows.map(([a, b]) => `<tr><td style="width:2.25in;font-weight:600">${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')).join('');
    return page(`${head(f, 'Out of something? Find it on the left and use the swap on the right.')}
      <table style="font-size:10.2pt"><tr><th>Instead of</th><th>Use this</th></tr>${rows}</table>
      <p class="note">${esc(f.note)}</p>
      <div class="tips">${f.tips.slice(1).map((t) => `<p>• ${esc(t)}</p>`).join('')}</div>`);
  }
  if (f.slug === 'meat-temperature-guide') {
    return page(`${head(f, 'Safe minimum internal temperatures (USDA guidelines).')}
      ${table(f.safe)}<p class="note">${esc(f.safe.note)}</p>
      <h2>Steak doneness</h2>${table(f.doneness)}<p class="note">${esc(f.doneness.note)}</p>
      <h2>How to check</h2><div class="tips" style="margin-top:4pt;font-size:9.5pt">${f.tips.map((t) => `<p>• ${esc(t)}</p>`).join('')}</div>`);
  }
  if (f.slug === 'weekly-meal-planner') {
    const p = f.planner;
    const lines = (n) => `<div class="lines">${'<div></div>'.repeat(n)}</div>`;
    return page(`${head(f, 'Week of: ____________________')}
      <table class="plan"><tr><th></th>${p.meals.map((m) => `<th>${esc(m)}</th>`).join('')}</tr>
      ${p.days.map((d) => `<tr><td class="day">${esc(d)}</td>${p.meals.map(() => '<td></td>').join('')}</tr>`).join('')}</table>
      <div class="cols" style="grid-template-columns:2.6fr 1fr;gap:0 18pt;margin-top:10pt">
        <div class="box"><h2>Grocery list</h2><div class="groc">${p.grocery.map((g) => `<div><h3>${esc(g)}</h3>${lines(7)}</div>`).join('')}</div></div>
        <div class="box"><h2>Prep ahead</h2><ul>${'<li>&nbsp;</li>'.repeat(p.prepLines)}</ul></div>
      </div>`);
  }
  if (f.bingo) {
    const g = f.bingo.goals;
    const cells = [...g.slice(0, 12).map((t) => `<div class="sq">${esc(t)}</div>`),
      `<div class="sq free"><b>${esc(f.bingo.free[0])}</b><span>${esc(f.bingo.free[1])}</span></div>`,
      ...g.slice(12).map((t) => `<div class="sq">${esc(t)}</div>`)].join("");
    return page(`${head(f, "Cross off a square every time you do it. Get a full line by spring, the whole card by December.")}
      <div class="bingo">${"BINGO".split("").map((l) => `<div class="hd">${l}</div>`).join("")}${cells}</div>
      <div class="tips" style="margin-top:14pt">${f.tips.map((t) => `<p>• ${esc(t)}</p>`).join("")}</div>`);
  }
  throw new Error(`no layout for ${f.slug}`);
}

const html = (f) => `<!doctype html><html><head><meta charset="utf-8"><title>${esc(f.title)}</title><style>${CSS}</style></head>
<body style="--c:${f.color}">${body(f)}</body></html>`;

const winPath = (p) => path.resolve(p).replace(/\//g, '\\');

function pinSvg(f) {
  const size = Math.min(84, Math.floor(800 / (Math.max(...f.pinTitle.map((l) => l.length)) * 0.58)));
  const lines = f.pinTitle.map((l, i) => `<text x="500" y="${190 + size * 0.75 + i * size * 1.08}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="#fbf7f0">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500">
  <rect width="1000" height="1500" fill="${f.color}"/>
  <circle cx="930" cy="90" r="210" fill="#ffffff" fill-opacity=".07"/>
  <circle cx="60" cy="1440" r="240" fill="#ffffff" fill-opacity=".07"/>
  <rect x="330" y="46" width="340" height="50" rx="25" fill="#fbf7f0"/>
  <text x="500" y="80" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="24" letter-spacing="5" fill="${f.color}">FREE PRINTABLE</text>
  ${lines}
  <text x="500" y="1424" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" letter-spacing="3" fill="#fbf7f0">DOWNLOAD FREE · THE GADGET PANTRY</text>
</svg>`;
}

for (const f of FREEBIES) {
  if (only && f.slug !== only) continue;
  const htmlFile = path.join(TMP, `${f.slug}.html`);
  fs.writeFileSync(htmlFile, html(f));
  const url = 'file:///' + htmlFile.replace(/\\/g, '/');
  const pdf = winPath(`${OUT}/${f.slug}.pdf`);
  execFileSync(CHROME, ['--headless', '--disable-gpu', '--no-pdf-header-footer', `--print-to-pdf=${pdf}`, url], { stdio: 'ignore' });
  const shot = path.join(TMP, `${f.slug}.png`);
  execFileSync(CHROME, ['--headless', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=2', '--window-size=816,1056', `--screenshot=${shot}`, url], { stdio: 'ignore' });

  await sharp(shot).resize(900).jpeg({ quality: 82, mozjpeg: true }).toFile(`${OUT}/${f.slug}-preview.jpg`);

  // pin: page preview card with a soft shadow on the brand color
  const W = 700, H = Math.round(W * 11 / 8.5), top = 380;
  const card = await sharp(shot).resize(W, H).png().toBuffer();
  const shadow = await sharp(Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${W + 80}" height="${H + 80}"><rect x="40" y="48" width="${W}" height="${H}" rx="6" fill="#000" fill-opacity=".35"/></svg>`)).blur(16).png().toBuffer();
  await sharp(Buffer.from(pinSvg(f)))
    .composite([{ input: shadow, left: 150 - 40, top: top - 40 }, { input: card, left: 150, top }])
    .png().toFile(`${OUT}/pins/${f.slug}.png`);
  console.log('made', f.slug, `${Math.round(fs.statSync(`${OUT}/${f.slug}.pdf`).size / 1024)} KB pdf`);
}
fs.rmSync(TMP, { recursive: true, force: true });
