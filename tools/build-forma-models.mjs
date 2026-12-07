// Builds our own 3D props from tools/forma/*.forma with Forma (https://github.com/wrong-nebula/forma, GPL-3.0)
// into game/public/assets/forma/*.glb (+ preview PNGs in tools/forma/previews/).
// Forma runs as an external tool via npx and is never bundled into the game, so its GPL licence doesn't apply
// to the game. The generated models are our own work. Usage: node tools/build-forma-models.mjs [name...]
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const here = path.dirname(fileURLToPath(import.meta.url));
const src = path.join(here, 'forma'), out = path.resolve(here, '..', 'game', 'public', 'assets', 'forma'), prev = path.join(src, 'previews');
fs.mkdirSync(out, { recursive: true }); fs.mkdirSync(prev, { recursive: true });
const only = process.argv.slice(2);
const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';
for (const f of fs.readdirSync(src).filter((n) => n.endsWith('.forma'))) {
  const name = f.replace(/\.forma$/, '');
  if (only.length && !only.includes(name)) continue;
  // relative paths from the repo root: the Windows shell would split absolute paths containing spaces
  const root = path.resolve(here, '..'), rel = (p) => path.relative(root, p).split(path.sep).join('/');
  execFileSync(npx, ['-y', 'forma-3d@0.4.5', 'eval', '--strict', '--out', rel(path.join(out, `${name}.glb`)), '--render', rel(path.join(prev, `${name}.png`)), rel(path.join(src, f))],
    { cwd: root, stdio: ['ignore', 'ignore', 'inherit'], shell: process.platform === 'win32' });
  console.log(`built ${name}.glb (${(fs.statSync(path.join(out, `${name}.glb`)).size / 1024).toFixed(0)} KB)`);
}
