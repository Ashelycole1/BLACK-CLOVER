// Menu content: chapters (STORY_BIBLE.md) and the character roster (research digests). Copy written by us.

export const CHAPTERS = [
  { id: 'ch1', n: 1, title: "The Boy's Vow", place: 'Hage, Forsaken Realm', ready: true },
  { id: 'ch2', n: 2, title: 'The Entrance Exam', place: 'Exam grounds by the Royal Capital', ready: true },
  { id: 'ch3', n: 3, title: 'First Mission', place: 'Sosshi village, with Magna and Noelle', ready: true },
  { id: 'ch4', n: 4, title: 'The Dungeon', place: 'Clover-Diamond border', ready: false },
  { id: 'ch5', n: 5, title: 'Royal Capital', place: 'Noble Realm', ready: false },
];

// stats: [label, 0..1, optional note]
export const ROSTER = [
  { id: 'asta', short: 'Asta', name: 'Asta', squad: 'Black Bulls', magic: 'Anti Magic', playable: true,
    bio: 'Born in Hage without a drop of mana. His five-leaf grimoire holds a devil and swords that cut magic itself.',
    stats: [['Power', 0.9], ['Speed', 0.7], ['Mana', 0, 'None. That is the point.'], ['Guts', 1]],
    moves: [['Demon-Slayer combo', 'Left click x3'], ['Anti Magic slash', 'Right click'], ['Bull Thrust', '1'],
      ['Black Slash', '2'], ['Black Hurricane', '3'], ['Black Meteorite', '4'], ['Black Asta', 'V, full gauge'], ['Dodge roll', 'Alt or C']] },
  { id: 'yuno', short: 'Yuno', name: 'Yuno', squad: 'Golden Dawn', magic: 'Wind Magic', playable: false,
    bio: "Asta's rival from the same church, chosen by the wind spirit Sylph. Few words, no wasted motion.",
    stats: [['Power', 0.75], ['Speed', 0.95], ['Mana', 0.95], ['Guts', 0.7]],
    moves: [['Joins in Arena mode', 'In development']] },
  { id: 'noelle', short: 'Noelle', name: 'Noelle Silva', squad: 'Black Bulls', magic: 'Water Magic', playable: false,
    bio: 'A royal of House Silva learning to control a vast, unruly mana. Proud, prickly, fiercely loyal.',
    stats: [['Power', 0.85], ['Speed', 0.55], ['Mana', 1], ['Guts', 0.75]],
    moves: [['Joins in Arena mode', 'In development']] },
  { id: 'yami', short: 'Yami', name: 'Yami Sukehiro', squad: 'Black Bulls captain', magic: 'Dark Magic', playable: false,
    bio: 'The Black Bulls captain from the Hino Country. He took Asta in when nobody else would.',
    stats: [['Power', 1], ['Speed', 0.8], ['Mana', 0.9], ['Guts', 0.95]],
    moves: [['Mentor in Story mode', 'Chapter 2']] },
];
