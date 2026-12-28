// Exploration progress, kept in localStorage. Corrupt or missing data starts fresh.
const KEY = 'clover.world.v1';
const LISTS = ['regions', 'shrines', 'camps', 'pages'];
export function loadWorld(storage = globalThis.localStorage) {
  let d = null; try { d = JSON.parse(storage?.getItem(KEY) || 'null'); } catch { /* start fresh */ }
  const s = { pos: Array.isArray(d?.pos) && d.pos.length === 3 && d.pos.every(Number.isFinite) ? d.pos : null };
  for (const k of LISTS) s[k] = new Set(Array.isArray(d?.[k]) ? d[k] : []);
  return s;
}
export function saveWorld(s, storage = globalThis.localStorage) {
  try { storage?.setItem(KEY, JSON.stringify({ pos: s.pos, ...Object.fromEntries(LISTS.map((k) => [k, [...s[k]]])) })); } catch { /* storage unavailable */ }
}
