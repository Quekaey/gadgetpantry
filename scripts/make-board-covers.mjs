// Board cover pins (1000x1500). Text stays inside the centre square so the
// cover still reads when Pinterest crops it. Run: node scripts/make-board-covers.mjs
import fs from 'node:fs';
import sharp from 'sharp';

const out = 'brand/board-covers';
fs.mkdirSync(out, { recursive: true });

const boards = [
  { file: '01-kitchen-gadgets-you-need', title: ['Kitchen', 'Gadgets', 'You Need'], sub: 'CLEVER TOOLS', bg: '#c2502e', ink: '#fbf7f0', dot: '#e2795a' },
  { file: '02-air-fryer-accessories-tips', title: ['Air Fryer', 'Accessories', '& Tips'], sub: 'COOK SMARTER', bg: '#2f4a3a', ink: '#fbf7f0', dot: '#46664f' },
  { file: '03-kitchen-finds-under-25', title: ['Kitchen', 'Finds', 'Under $25'], sub: 'BUDGET PICKS', bg: '#f2b13c', ink: '#2b2620', dot: '#f6c86f' },
  { file: '04-gifts-for-home-cooks', title: ['Gifts for', 'Home', 'Cooks'], sub: 'GIFT IDEAS', bg: '#8e2f3c', ink: '#fbf7f0', dot: '#a94a57' },
  { file: '05-kitchen-organization-ideas', title: ['Kitchen', 'Organization', 'Ideas'], sub: 'TIDY KITCHEN', bg: '#e7eddf', ink: '#2f4a3a', dot: '#d3dec6' },
  { file: '06-cookware-cast-iron', title: ['Cookware', '& Cast', 'Iron'], sub: 'POTS & PANS', bg: '#2b2620', ink: '#fbf7f0', dot: '#463f36' },
  { file: '07-baking-tools-bakeware', title: ['Baking', 'Tools &', 'Bakeware'], sub: 'BAKE IT BETTER', bg: '#f5e1cf', ink: '#9e3e21', dot: '#ecd0b8' },
  { file: '08-small-kitchen-appliances', title: ['Small', 'Kitchen', 'Appliances'], sub: 'COUNTERTOP HEROES', bg: '#3c5a7a', ink: '#fbf7f0', dot: '#55759a' },
  { file: '09-coffee-station-ideas', title: ['Coffee', 'Station', 'Ideas'], sub: 'COFFEE BAR', bg: '#6b4a32', ink: '#fbf7f0', dot: '#85603f' },
  { file: '10-kitchen-must-haves-new-homes', title: ['Kitchen', 'Must-Haves', 'New Homes'], sub: 'STARTER CHECKLIST', bg: '#fbf7f0', ink: '#c2502e', dot: '#f5e1cf' },
  { file: '11-kitchen-cleaning-gadgets', title: ['Kitchen', 'Cleaning', 'Gadgets'], sub: 'SPARKLING CLEAN', bg: '#dcecee', ink: '#2c5866', dot: '#c6dfe2' },
  { file: '12-free-kitchen-printables', title: ['Free', 'Kitchen', 'Printables'], sub: 'PRINT & STICK', bg: '#6b7a45', ink: '#fbf7f0', dot: '#7d8c55' },
  { file: '13-kitchen-upgrades', title: ["Kitchen", "Upgrades"], sub: "EASY MAKEOVERS", bg: '#1f3b4d', ink: '#fbf7f0', dot: '#2e5068' },
  { file: '14-meal-prep-ideas', title: ["Meal Prep", "Ideas"], sub: "PREP SMARTER", bg: '#4f6b3a', ink: '#fbf7f0', dot: '#5f7d48' },
  { file: '15-small-kitchen-ideas', title: ["Small", "Kitchen", "Ideas"], sub: "SMALL SPACE", bg: '#e9d8c4', ink: '#7a4a2a', dot: '#dcc6ad' },
  { file: '16-fridge-organization', title: ["Fridge", "Organization"], sub: "FRESH & TIDY", bg: '#d7e8e1', ink: '#2c5a4e', dot: '#c3dcd2' },
  { file: '17-hosting-entertaining', title: ["Hosting &", "Entertaining"], sub: "GATHER IN STYLE", bg: '#5a2e3a', ink: '#fbf7f0', dot: '#6e3d4b' },
  { file: '18-grilling-bbq-tools', title: ["Grilling &", "BBQ Tools"], sub: "FIRE IT UP", bg: '#2b2620', ink: '#f2b13c', dot: '#3d362e' },
  { file: '19-lunch-box-ideas', title: ["Lunch Box", "Ideas"], sub: "PACKED WITH LOVE", bg: '#f2b13c', ink: '#2b2620', dot: '#f6c86f' },
  { file: '20-bread-sourdough-baking', title: ["Bread &", "Sourdough", "Baking"], sub: "FRESH LOAVES", bg: '#c9a77c', ink: '#2b2620', dot: '#bf9a6c' },
  { file: '21-thanksgiving-kitchen-essentials', title: ["Thanksgiving", "Kitchen", "Essentials"], sub: "HOLIDAY COOKING", bg: '#9e5a1e', ink: '#fbf7f0', dot: '#b06a2c' },
  { file: '22-tea-station-ideas', title: ["Tea", "Station", "Ideas"], sub: "TEA TIME", bg: '#b7c9a8', ink: '#33452a', dot: '#a6bb95' },
  { file: '23-home-bar-cocktail-tools', title: ["Home Bar &", "Cocktail", "Tools"], sub: "CHEERS", bg: '#1d2b3a', ink: '#e9c46a', dot: '#2a3b4e' },
  { file: '24-healthy-kitchen-smoothies', title: ["Healthy", "Kitchen &", "Smoothies"], sub: "FEEL GOOD FOOD", bg: '#e8a87c', ink: '#3b2a20', dot: '#eebb96' },
  { file: '25-baking-with-kids', title: ["Baking", "with Kids"], sub: "LITTLE BAKERS", bg: '#f4c6c6', ink: '#8e2f3c', dot: '#efb2b2' },
  { file: '26-viral-kitchen-gadgets', title: ["Viral", "Kitchen", "Gadgets"], sub: "AS SEEN ONLINE", bg: '#c2502e', ink: '#fbf7f0', dot: '#d0664a' },
];

const esc = (s) => s.replace(/&/g, '&amp;');

function svg(b) {
  const longest = Math.max(...b.title.map((l) => l.length));
  const size = Math.min(128, Math.floor(720 / (longest * 0.6)));
  const lh = size * 1.08;
  const top = 750 - (lh * b.title.length) / 2 + size * 0.8;
  const lines = b.title.map((l, i) =>
    `<text x="500" y="${top + i * lh}" text-anchor="middle" font-family="Georgia, serif" font-weight="700" font-size="${size}" fill="${b.ink}">${esc(l)}</text>`).join('');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1000" height="1500">
  <rect width="1000" height="1500" fill="${b.bg}"/>
  <circle cx="900" cy="120" r="260" fill="${b.dot}"/>
  <circle cx="80" cy="1400" r="300" fill="${b.dot}"/>
  <rect x="70" y="320" width="860" height="860" rx="40" fill="none" stroke="${b.ink}" stroke-opacity=".35" stroke-width="4"/>
  <text x="500" y="${top - size * 1.05}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="34" letter-spacing="8" fill="${b.ink}" fill-opacity=".85">${esc(b.sub)}</text>
  ${lines}
  <rect x="420" y="${top + (b.title.length - 1) * lh + 50}" width="160" height="6" rx="3" fill="${b.ink}" fill-opacity=".7"/>
  <text x="500" y="${top + (b.title.length - 1) * lh + 120}" text-anchor="middle" font-family="Arial, sans-serif" font-weight="700" font-size="30" letter-spacing="5" fill="${b.ink}" fill-opacity=".8">THE GADGET PANTRY</text>
</svg>`;
}

for (const b of boards) await sharp(Buffer.from(svg(b))).png().toFile(`${out}/${b.file}.png`);

// contact sheet preview (square crops = how covers look)
const SP = process.argv[2];
if (SP) {
  const tiles = await Promise.all(boards.map((b) =>
    sharp(`${out}/${b.file}.png`).extract({ left: 0, top: 250, width: 1000, height: 1000 }).resize(300, 300).png().toBuffer()));
  await sharp({ create: { width: 5 * 310, height: 2 * 310, channels: 3, background: '#ffffff' } })
    .composite(tiles.map((t, i) => ({ input: t, left: (i % 5) * 310 + 5, top: Math.floor(i / 5) * 310 + 5 })))
    .png().toFile(`${SP}/covers-sheet.png`);
}
console.log('covers:', boards.length);
