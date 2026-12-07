// Scans game/public/assets/**/*.glb|gltf (CC0 packs you dropped in) and writes game/public/assets/manifest.json,
// categorising models by filename so the game can dress the Clover Kingdom with them automatically.
// Usage: node tools/build-asset-manifest.mjs     (no dependencies)
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'game', 'public', 'assets');
const CATEGORIES = [
  ['landmark', /windmill|watermill|fountain|statue|well-?big/i], // placed at fixed spots (data/arenas/*.js landmarks)
  ['banner', /banner|flag/i],
  ['tree', /tree|pine|birch|oak|maple|willow|palm/i],
  ['bush', /bush|shrub|hedge|fern/i],
  ['rock', /rock|stone|boulder|pebble/i],
  ['flower', /flower|plant|grass|mushroom|clover/i],
  ['fence', /fence|wall_?low|railing/i],
  ['barrel', /barrel|keg|bucket/i],
  ['crate', /crate|box|chest|sack|bag/i],
  ['cart', /cart|wagon|wheelbarrow|wheel/i],
  ['light', /lantern|lamp|torch|candle/i],
  ['stall', /stall|market|tent|awning/i],
  ['house', /house|home|building|tavern|inn|shop|mill|tower|church|barn/i],
];

function walk(dir, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) { if (e.name !== 'forma') walk(p, out); } // forma/ = hand-placed props, not random dressing
    else if (/\.(glb|gltf)$/i.test(e.name)) out.push(p);
  }
  return out;
}

const files = walk(root);
const models = files.map((f) => {
  const rel = path.relative(root, f).split(path.sep).join('/');
  const name = path.basename(f).replace(/\.(glb|gltf)$/i, '');
  const cat = CATEGORIES.find(([, re]) => re.test(name))?.[0] || 'other';
  return { file: rel, name, category: cat };
});
const counts = {};
for (const m of models) counts[m.category] = (counts[m.category] || 0) + 1;
fs.mkdirSync(root, { recursive: true });
fs.writeFileSync(path.join(root, 'manifest.json'), JSON.stringify({ generated: new Date().toISOString(), models }, null, 1));
console.log(`manifest: ${models.length} models`, counts);
