// Character factory: a VRoid model at public/models/<id>.vrm wins; otherwise the procedural humanoid.
import { buildHumanoid } from './humanoid.js';
import { vrmExists, loadVrmCharacter } from './vrmCharacter.js';

export async function createCharacter(id, looks) {
  const url = `${import.meta.env.BASE_URL}models/${id}.vrm`;
  if (await vrmExists(url)) {
    try { return await loadVrmCharacter(url, looks); } catch (e) { console.warn(`[characters] ${url} failed, using procedural model`, e); }
  }
  return buildHumanoid(looks);
}
