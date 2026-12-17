// Brand images for Pinterest profile. Run: node scripts/make-brand.mjs
import fs from 'node:fs';
import sharp from 'sharp';
fs.mkdirSync('brand', { recursive: true });

// Pan logo: cream pan + golden yolk, drawn around (cx, cy) at scale s
const pan = (cx, cy, s) => `
  <g transform="translate(${cx} ${cy}) scale(${s})">
    <rect x="62" y="-14" width="120" height="28" rx="14" fill="#fbf7f0"/>
    <circle cx="0" cy="0" r="100" fill="#fbf7f0"/>
    <circle cx="0" cy="0" r="78" fill="#efe3d1"/>
    <path d="M-52,-8 C-60,-48 -10,-62 18,-50 C52,-40 60,-4 44,22 C30,48 -20,56 -40,36 C-54,24 -48,12 -52,-8Z" fill="#fff"/>
    <circle cx="-2" cy="-2" r="24" fill="#f2b13c"/>
  </g>`;

// 1) Icon version (best for small circle)
const icon = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000">
  <rect width="1000" height="1000" fill="#c2502e"/>
  ${pan(440, 500, 2.6)}
</svg>`;

// 2) Icon + name version
const named = `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1000">
  <rect width="1000" height="1000" fill="#c2502e"/>
  ${pan(450, 390, 1.75)}
  <text x="500" y="690" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="92" fill="#fbf7f0">Gadget</text>
  <text x="500" y="790" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="92" fill="#fbf7f0">Pantry</text>
</svg>`;

await sharp(Buffer.from(icon)).png().toFile('brand/pinterest-profile-icon.png');
await sharp(Buffer.from(named)).png().toFile('brand/pinterest-profile-named.png');

// Circle preview (how Pinterest shows it)
const mask = Buffer.from('<svg width="1000" height="1000"><circle cx="500" cy="500" r="500"/></svg>');
for (const n of ['icon', 'named']) {
  await sharp(`brand/pinterest-profile-${n}.png`).composite([{ input: mask, blend: 'dest-in' }]).png()
    .toFile(`C:/Users/Que/AppData/Local/Temp/claude/s/956972685530/scratchpad/preview-${n}.png`);
}
console.log('done');
