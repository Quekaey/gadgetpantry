// Animated Pinterest video pin (1080x1920 MP4) built straight from a carousel.json.
// Each slide gets: a moving photo (zoom in / zoom out / pan, varied per slide), a cream text panel
// that slides up, text that fades and rises in a moment later, varied transitions between slides,
// and a progress bar along the top so viewers can see how far there is to go.
// Usage (from site/): node scripts/make-video-pin-pro.mjs "<folder with carousel.json>" [secondsPerSlide=3] [--music track.mp3]
// --music: a ROYALTY-FREE track you have the rights to (e.g. Pixabay Music). It is trimmed to the video, faded in/out and kept soft.
// carousel.json: same format as make-tiktok-carousel.mjs (photos are relative to the json file).
// Writes <folder>/video.mp4. Needs ffmpeg on PATH.
// Optional: --json other.json reads that file instead and writes other.mp4. A slide can set "dur" (seconds) to override the default length.
import sharp from 'sharp';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const argv = process.argv.slice(2);
const ji = argv.indexOf('--json');
const jsonName = ji >= 0 ? argv.splice(ji, 2)[1] : 'carousel.json';
const mi = argv.indexOf('--music');
const music = mi >= 0 ? path.resolve(argv.splice(mi, 2)[1]) : null;
if (music && !fs.existsSync(music)) throw new Error('Music file not found: ' + music);
const dir = path.resolve(argv[0] ?? '.');
const D = Number(argv[1] ?? 3);
const cfg = JSON.parse(fs.readFileSync(path.join(dir, jsonName), 'utf8'));
const outName = jsonName === 'carousel.json' ? 'video.mp4' : jsonName.replace(/\.json$/, '.mp4');
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'vpin-'));

const W = 1080, H = 1920, PHOTO_H = 1180, PANEL_TOP = 1120, FPS = 30, T = 0.6;
const INK = '#2b2620', MUTED = '#6f665b', ACCENT = '#c2502e', CREAM = '#fbf7f0';
const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

async function photoBlock(s) {
  const src = (p) => path.resolve(dir, p);
  if (s.photos.length === 1) {
    let img = sharp(src(s.photos[0]));
    if (s.crop) img = img.extract(s.crop);
    return img.resize(W, PHOTO_H, { fit: 'cover', position: s.position ?? 'attention' }).png().toBuffer();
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

function textSvg(s) {
  const big = s.title.length > 2 ? 78 : 88, lh = big * 1.15;
  let y = PANEL_TOP + 120;
  let t = `<text x="540" y="${y}" text-anchor="middle" font-family="Arial, sans-serif" font-size="30" font-weight="700" letter-spacing="6" fill="${ACCENT}">${esc(s.eyebrow)}</text>`;
  y += 40;
  for (const line of s.title) { y += lh; t += `<text x="540" y="${y}" text-anchor="middle" font-family="Georgia, serif" font-size="${big}" font-weight="700" fill="${INK}">${esc(line)}</text>`; }
  y += 75;
  t += `<text x="540" y="${y}" text-anchor="middle" font-family="Georgia, serif" font-style="italic" font-size="46" fill="${MUTED}">${esc(s.sub)}</text>`;
  t += `<text x="540" y="${Math.max(1640, y + 90)}" text-anchor="middle" font-family="Arial, sans-serif" font-size="28" font-weight="700" letter-spacing="5" fill="${ACCENT}">THE GADGET PANTRY</text>`;
  return `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">${t}</svg>`;
}
const panelSvg = `<svg width="${W}" height="${H}" xmlns="http://www.w3.org/2000/svg">
  <rect x="0" y="${PANEL_TOP}" width="${W}" height="${H - PANEL_TOP}" rx="48" fill="${CREAM}"/>
  <rect x="0" y="${PANEL_TOP + 60}" width="${W}" height="${H - PANEL_TOP - 60}" fill="${CREAM}"/></svg>`;

// camera moves, cycled so neighbouring slides never move the same way
const MOVES = [
  (F) => ({ z: `1+0.12*on/${F}`, x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' }),            // zoom in
  (F) => ({ z: '1.14', x: `(iw-iw/zoom)*on/${F}`, y: 'ih/2-(ih/zoom/2)' }),                    // pan left -> right
  (F) => ({ z: `1.14-0.12*on/${F}`, x: 'iw/2-(iw/zoom/2)', y: 'ih/2-(ih/zoom/2)' }),         // zoom out
  (F) => ({ z: '1.14', x: `(iw-iw/zoom)*(1-on/${F})`, y: 'ih/2-(ih/zoom/2)' }),                // pan right -> left
  (F) => ({ z: `1+0.12*on/${F}`, x: 'iw/2-(iw/zoom/2)', y: `(ih-ih/zoom)*0.25*on/${F}` }),   // zoom in, drift down
];
const TRANSITIONS = ['smoothleft', 'circleopen', 'slideup', 'smoothright', 'wipeleft', 'fadeblack', 'smoothup', 'circleclose'];

const n = cfg.slides.length;
const durs = cfg.slides.map((s, i) => s.dur ?? (i === 0 ? D + 0.6 : i === n - 1 ? D + 1.4 : D));
const total = durs.reduce((a, b) => a + b, 0) - T * (n - 1);
const args = ['-y'];
const f = [];
for (const [i, s] of cfg.slides.entries()) {
  const p = path.join(TMP, `p${i}.png`), pan = path.join(TMP, `panel.png`), tx = path.join(TMP, `t${i}.png`);
  const blockBuf = await photoBlock(s);
  // full frame: the photo on top, and a blurred, flipped copy below it, so the panel visibly slides up over it
  const under = await sharp(blockBuf).flip().resize(W, H - PHOTO_H + 40, { fit: 'cover', position: 'north' }).blur(28).modulate({ brightness: 0.85 }).toBuffer();
  await sharp({ create: { width: W, height: H, channels: 3, background: CREAM } })
    .composite([{ input: under, left: 0, top: PHOTO_H - 40 }, { input: blockBuf, left: 0, top: 0 }]).png().toFile(p);
  if (i === 0) await sharp(Buffer.from(panelSvg)).png().toFile(pan);
  await sharp(Buffer.from(textSvg(s))).png().toFile(tx);
  const d = durs[i].toFixed(2), F = Math.round(durs[i] * FPS);
  args.push('-loop', '1', '-t', d, '-i', p, '-loop', '1', '-t', d, '-i', pan, '-loop', '1', '-t', d, '-i', tx);
  const a = i * 3, m = MOVES[i % MOVES.length](F);
  const o = i === 0 ? 0 : T; // wait for the transition to finish before the panel comes in
  // photo frame: 2x upscale for smooth motion, then the camera move
  f.push(`[${a}:v]scale=${W * 2}:${H * 2},zoompan=z='${m.z}':x='${m.x}':y='${m.y}':d=${F}:s=${W}x${H}:fps=${FPS},setsar=1,format=yuva420p[ph${i}]`);
  // panel slides up from below (ease-out), text fades + rises in 0.25s later
  f.push(`[${a + 1}:v]format=rgba[pn${i}]`);
  f.push(`[${a + 2}:v]format=rgba,fade=in:st=${(o + 0.25).toFixed(2)}:d=0.45:alpha=1[tx${i}]`);
  f.push(`[ph${i}][pn${i}]overlay=0:'if(lt(t,${o}),${H - PANEL_TOP},if(lt(t,${o}+0.5),${H - PANEL_TOP}*pow(1-(t-${o})/0.5,3),0))':eval=frame[b${i}]`);
  f.push(`[b${i}][tx${i}]overlay=0:'if(lt(t,${o}+0.7),60*pow(1-max(t-${o}-0.25,0)/0.45,2),0)':eval=frame,fps=${FPS},format=yuv420p[v${i}]`);
}
let prev = 'v0', offset = 0;
for (let i = 1; i < n; i++) {
  offset += durs[i - 1] - T;
  const out = `x${i}`;
  f.push(`[${prev}][v${i}]xfade=transition=${TRANSITIONS[(i - 1) % TRANSITIONS.length]}:duration=${T}:offset=${offset.toFixed(2)}[${out}]`);
  prev = out;
}
// progress bar along the top
f.push(`color=c=0xc2502e:s=${W}x14:r=${FPS}:d=${total.toFixed(2)}[bar]`);
f.push(`[${prev}]drawbox=x=0:y=0:w=${W}:h=14:color=0xfbf7f0@0.55:t=fill[bg]`);
f.push(`[bg][bar]overlay=x='-${W}+${W}*t/${total.toFixed(2)}':y=0:eval=frame:shortest=1[out]`);
let audioMap = [];
if (music) {
  const ai = n * 3;
  args.push('-i', music);
  f.push(`[${ai}:a]atrim=0:${total.toFixed(2)},asetpts=N/SR/TB,afade=t=in:st=0:d=1,afade=t=out:st=${(total - 2).toFixed(2)}:d=2,volume=0.8[aud]`);
  audioMap = ['-map', '[aud]', '-c:a', 'aac', '-b:a', '160k'];
}
args.push('-filter_complex', f.join(';'), '-map', '[out]', ...audioMap, '-r', String(FPS), '-t', total.toFixed(2),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', path.join(dir, outName));
execFileSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
fs.rmSync(TMP, { recursive: true, force: true });
console.log(`made ${outName}: ${n} slides, about ${total.toFixed(1)}s`);
