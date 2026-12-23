// Turn slide-01.jpg ... slide-NN.jpg (1080x1920) into a Pinterest video pin (video.mp4)
// with a slow zoom on each slide and soft cross-fades. Needs ffmpeg on PATH.
// Usage (from site/): node scripts/make-video-pin.mjs "<folder>" [secondsPerSlide=2.8]
import fs from 'node:fs';
import path from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = path.resolve(process.argv[2] ?? '.');
const D = Number(process.argv[3] ?? 2.8), T = 0.5, FPS = 30;
const slides = fs.readdirSync(dir).filter((f) => /^slide-\d+\.jpg$/.test(f)).sort();
if (!slides.length) throw new Error('No slide-NN.jpg files in ' + dir);

const durs = slides.map((_, i) => (i === 0 || i === slides.length - 1 ? D + 0.7 : D));
const args = ['-y'];
for (const s of slides) args.push('-i', path.join(dir, s));
const f = [];
slides.forEach((_, i) => {
  const frames = Math.round(durs[i] * FPS);
  // upscale first so the zoom is smooth, then zoom from 1.00 to about 1.06, centred
  f.push(`[${i}:v]scale=2160:3840,zoompan=z='1+0.06*on/${frames}':x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':d=${frames}:s=1080x1920:fps=${FPS},setsar=1,format=yuv420p[v${i}]`);
});
let prev = 'v0', offset = 0;
for (let i = 1; i < slides.length; i++) {
  offset += durs[i - 1] - T;
  const out = i === slides.length - 1 ? 'out' : `x${i}`;
  f.push(`[${prev}][v${i}]xfade=transition=fade:duration=${T}:offset=${offset.toFixed(2)}[${out}]`);
  prev = out;
}
if (slides.length === 1) f.push('[v0]copy[out]');
args.push('-filter_complex', f.join(';'), '-map', '[out]', '-r', String(FPS),
  '-c:v', 'libx264', '-preset', 'medium', '-crf', '20', '-pix_fmt', 'yuv420p', '-movflags', '+faststart',
  path.join(dir, 'video.mp4'));
execFileSync('ffmpeg', args, { stdio: ['ignore', 'ignore', 'inherit'] });
const total = durs.reduce((a, b) => a + b, 0) - T * (slides.length - 1);
console.log(`made video.mp4: ${slides.length} slides, about ${total.toFixed(1)}s`);
