// Enemy tunables (COMBAT_AND_BALANCE.md). Thugs and rogue mages are game additions; Revchi is canon (Ch 1 boss).

export const ENEMIES = {
  thug: {
    looks: 'thug', hp: 40, speed: 3.3, radius: 0.45, kind: 'melee',
    attack: { anim: 'enemySwing', range: 1.7, reach: 1.5, radius: 1.1, damage: 8, telegraph: 0.5, active: 0.12, recover: 0.75, knock: 5 },
    stagger: 0.35, knockResist: 0, gaugeOnHit: true,
  },
  rogueMage: {
    looks: 'rogueMage', hp: 28, speed: 3.0, radius: 0.4, kind: 'caster',
    keepMin: 7, keepMax: 11,
    attack: { anim: 'cast', telegraph: 0.45, recover: 0.5, interval: 2.5, damage: 10, speed: 8, projRadius: 0.35, life: 3, color: 0xb36bff },
    stagger: 0.4, knockResist: 0,
  },
  revchi: {
    looks: 'revchi', hp: 900, speed: 3.6, radius: 0.5, kind: 'boss', name: 'Revchi Salik',
    shield: 100, // chain shield: Anti Magic breaks it instantly
    lash: { telegraph: 0.7, length: 9, width: 1.2, damage: 14, recover: 0.8, knock: 7 },
    bind: { telegraph: 0.9, radius: 2.2, damage: 6, root: 1.2, recover: 0.6 },
    volley: { count: 5, spread: 0.5, speed: 9, damage: 9, projRadius: 0.3, life: 3, color: 0x9aa3ad, telegraph: 0.5 },
    phase2At: 0.5, pillarArmor: 0.6, pillarCount: 3, // takes 60% damage while any pillar stands pillarInterval: 3.2, stagger: 0.25, knockResist: 0.7,
  },
};

export const DIRECTOR = { maxMeleeAttackers: 2, maxCasters: 2, maxActive: 6, separation: 1.3 };
