// Menu content: chapters (STORY_BIBLE.md) and the character roster (research digests). Copy written by us.

export const CHAPTERS = [
  { id: 'ch1', n: 1, title: "The Boy's Vow", place: 'Hage, Forsaken Realm', brief: 'A grimoire thief has come for the ceremony. Hold the village square and break his chains.', goals: ['Survive three waves in the square', 'Shatter the chain shield with Anti Magic', 'Defeat Revchi'], ready: true },
  { id: 'ch2', n: 2, title: 'The Entrance Exam', place: 'Exam grounds by the Royal Capital', brief: 'Nine captains are watching. Win two rounds of duels, then beat a proud rival examinee.', goals: ['Win two duel rounds', 'Defeat Sekke in front of the captains'], ready: true },
  { id: 'ch3', n: 3, title: 'First Mission', place: 'Sosshi village, with Magna and Noelle', brief: 'Ice mages have sealed off a village. Fight through the frost with your squad and protect the people.', goals: ['Break three waves of ice mages', 'Fight beside Magna and Noelle', 'Defeat Heath'], ready: true },
  { id: 'ch4', n: 4, title: 'The Dungeon', place: 'Clover-Diamond border', brief: '', ready: false },
  { id: 'ch5', n: 5, title: 'Royal Capital', place: 'Noble Realm', brief: '', ready: false },
];

// stats: [label, 0..1, optional note]
export const ROSTER = [
  { id: 'asta', short: 'Asta', name: 'Asta', squad: 'Black Bulls', magic: 'Anti Magic', playable: true,
    bio: 'Born in Hage without a drop of mana. His five-leaf grimoire holds a devil and swords that cut magic itself.',
    stats: [['Power', 0.9], ['Speed', 0.7], ['Mana', 0, 'None. That is the point.'], ['Guts', 1]],
    moves: [['Demon-Slayer combo', 'Left click', 'combo', 'Three heavy swings. The last one knocks enemies back.'], ['Anti Magic slash', 'Right click', 'parry', 'Cuts incoming spells and fills your gauge.'],
      ['Bull Thrust', '1', 'thrust', 'Charge eight metres through a line of enemies.'], ['Black Slash', '2', 'slash', 'Throw a short wave of Anti Magic.'],
      ['Black Hurricane', '3', 'hurricane', 'Spin twice and hit everyone around you.'], ['Black Meteorite', '4', 'meteorite', 'Leap, then slam the ground.'],
      ['Black Asta', 'V', 'form', 'Full gauge: ten seconds of faster, stronger attacks.'], ['Dodge roll', 'C', 'dodge', 'Slip past an attack. Perfect timing fills the gauge.']] },
  { id: 'yuno', short: 'Yuno', name: 'Yuno', squad: 'Golden Dawn', magic: 'Wind Magic', playable: false,
    bio: "Asta's rival from the same church, chosen by the wind spirit Sylph. Few words, no wasted motion.",
    stats: [['Power', 0.75], ['Speed', 0.95], ['Mana', 0.95], ['Guts', 0.7]],
    moves: [['Not playable yet', 'Soon', 'dodge', 'You can study this fighter in the Codex.']] },
  { id: 'noelle', short: 'Noelle', name: 'Noelle Silva', squad: 'Black Bulls', magic: 'Water Magic', playable: false,
    bio: 'A royal of House Silva learning to control a vast, unruly mana. Proud, prickly, fiercely loyal.',
    stats: [['Power', 0.85], ['Speed', 0.55], ['Mana', 1], ['Guts', 0.75]],
    moves: [['Not playable yet', 'Soon', 'dodge', 'You can study this fighter in the Codex.']] },
  { id: 'yami', short: 'Yami', name: 'Yami Sukehiro', squad: 'Black Bulls captain', magic: 'Dark Magic', playable: false,
    bio: 'The Black Bulls captain from the Hino Country. He took Asta in when nobody else would.',
    stats: [['Power', 1], ['Speed', 0.8], ['Mana', 0.9], ['Guts', 0.95]],
    moves: [['Story mentor', 'Soon', 'parry', 'Not playable yet. You meet him in chapter 2.']] },
];
