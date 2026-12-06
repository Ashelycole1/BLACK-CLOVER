// Codex entries: facts from research/BLACK_CLOVER_RESEARCH.md + CHARACTER_DESIGNS.md, blurbs written by us.
// `moves` = animations the viewer can preview (keys of characters/poses.js ACTIONS, plus loco states).

export const CODEX = [
  { id: 'asta', magic: 'Anti Magic (no mana)', group: 'Black Bull', grimoire: 'Five-leaf clover (holds the devil Liebe)',
    blurb: 'An orphan from Hage born without a drop of mana. He swore to become the Wizard King anyway, and swings a sword that cuts magic itself.',
    moves: ['attack1', 'attack2', 'attack3', 'slash', 'thrust', 'hurricane', 'meteorite'], playable: true },
  { id: 'yuno', magic: 'Wind Magic (Sylph), later Star Magic', group: 'Golden Dawn', grimoire: 'Four-leaf clover',
    blurb: "Asta's rival and brother from the same church. A prodigy chosen by the wind spirit Sylph. He talks little and never slows down.",
    moves: ['cast'], playable: false },
  { id: 'noelle', magic: 'Water Magic (later Undine)', group: 'Black Bull', grimoire: 'Royal House Silva',
    blurb: 'A royal of House Silva who once could not control her enormous mana. Proud, prickly, and fiercely loyal to her squad.',
    moves: ['cast'], playable: false },
  { id: 'yami', magic: 'Dark Magic, Ki', group: 'Black Bull (captain)', grimoire: 'Dark Magic',
    blurb: 'The Black Bulls captain from the Hino Country. Blunt, lazy-looking and terrifying, he took Asta in when no one else would.',
    moves: ['attack1', 'attack3'], playable: false },
  { id: 'revchi', magic: 'Chain Magic', group: 'Former Purple Orca', grimoire: 'Chain Magic',
    blurb: 'A former Magic Knight turned grimoire thief. He targets the four-leaf grimoire at the acceptance ceremony. Chapter 1 boss.',
    moves: ['cast', 'enemySwing'], playable: false },
  { id: 'thug', magic: 'Brawler', group: 'Hired muscle (game original)', grimoire: 'None',
    blurb: 'Hired muscle that Revchi paid to keep the village busy. Slow but heavy: read the wind-up and dodge.',
    moves: ['enemySwing'], playable: false },
  { id: 'rogueMage', magic: 'Magic bullets', group: 'Rogue mage (game original)', grimoire: 'Stolen',
    blurb: 'A hooded mage who keeps their distance and fires slow spells. Every spell can be cut by the Anti Magic slash.',
    moves: ['cast'], playable: false },
];
