// Original score, written for this game. Notes are semitones above each theme's root; null = rest.
// chords: one per bar. ostinato: 16 steps, chord-tone index (0-3, 3 = octave). tune: [step in 16ths, note, length] over the whole loop.
// form: which layers play in each pass of the loop, so a long fight keeps building and releasing.
const HIT = (s) => [...s].map((c) => (c === '.' ? 0 : c === 'x' ? 0.6 : 1));

export const THEMES = {
  // the hall: a slow pulse, low strings and a lone horn call
  menu: {
    bpm: 72, root: 38,
    chords: [[0, 7, 15], [-4, 8, 15], [3, 10, 19], [-2, 5, 14], [0, 7, 15], [-4, 3, 12], [-7, 5, 12], [-5, 7, 14]],
    ostinato: [0, null, null, 1, null, null, 2, null, 0, null, null, 1, null, null, 3, null],
    tune: [[0, 24, 10], [10, 26, 2], [12, 27, 4], [16, 31, 12], [28, 29, 4], [32, 27, 8], [40, 26, 4], [44, 22, 4], [48, 26, 16], [64, 24, 8], [72, 27, 8], [80, 34, 10], [90, 32, 6], [96, 29, 12], [108, 27, 4], [112, 26, 16]],
    drums: { low: HIT('X.......x.......'), mid: HIT('..............x.'), tick: HIT('................') },
    form: [['pad', 'sub'], ['pad', 'sub', 'ost'], ['pad', 'sub', 'ost', 'tune', 'drums'], ['pad', 'ost', 'tune', 'drums', 'sub', 'choir']],
  },
  // the open road: bright, unhurried, major with a lifted fourth
  explore: {
    bpm: 84, root: 41,
    chords: [[0, 7, 16], [2, 9, 18], [-3, 4, 12], [-5, 7, 14], [0, 7, 16], [5, 12, 21], [-3, 9, 16], [-5, 2, 11]],
    ostinato: [0, null, 1, null, 2, null, 3, null, 1, null, 2, null, 3, null, 2, null],
    tune: [[0, 24, 6], [6, 28, 2], [8, 31, 8], [16, 30, 6], [22, 28, 2], [24, 26, 8], [32, 28, 12], [44, 24, 4], [48, 26, 16], [64, 31, 6], [70, 28, 2], [72, 36, 8], [80, 33, 10], [90, 31, 6], [96, 28, 12], [108, 24, 4], [112, 23, 16]],
    drums: { low: HIT('x.......x.......'), mid: HIT('................'), tick: HIT('................') },
    form: [['pad', 'ost'], ['pad', 'ost', 'tune', 'sub'], ['pad', 'sub', 'choir'], ['pad', 'ost', 'tune', 'sub', 'drums', 'choir']],
  },
  // battle: driving strings over big drums
  battle: {
    bpm: 132, root: 38,
    chords: [[0, 7, 15], [0, 7, 15], [-4, 8, 15], [-2, 10, 17], [0, 7, 15], [3, 10, 19], [-4, 8, 15], [-5, 7, 11]],
    ostinato: [0, 0, 3, 0, 1, 0, 3, 0, 2, 0, 3, 0, 1, 2, 3, 1],
    tune: [[0, 24, 6], [6, 27, 2], [8, 31, 8], [16, 29, 4], [20, 27, 4], [24, 26, 8], [32, 27, 6], [38, 32, 2], [40, 31, 8], [48, 34, 6], [54, 33, 2], [56, 29, 8], [64, 36, 6], [70, 34, 2], [72, 31, 8], [80, 34, 6], [86, 31, 2], [88, 27, 8], [96, 32, 8], [104, 31, 4], [108, 27, 4], [112, 26, 8], [120, 23, 8]],
    drums: { low: HIT('X..x..X...x.X...'), mid: HIT('....X..x....X.xx'), tick: HIT('x.xxx.xxx.xxx.xx') },
    form: [['ost', 'drums', 'sub'], ['ost', 'drums', 'sub', 'pad', 'tune'], ['ost', 'drums', 'sub', 'brass', 'tune', 'choir'], ['ost', 'pad', 'sub', 'choir']],
  },
  // boss: faster, lower, with a grinding half step and brass swells
  boss: {
    bpm: 146, root: 35, gain: 0.62, // densest arrangement: levelled to sit beside the others
    chords: [[0, 7, 12], [1, 8, 13], [0, 7, 15], [-2, 6, 13], [0, 7, 12], [1, 8, 17], [3, 10, 18], [-1, 6, 11]],
    ostinato: [0, 0, 0, 3, 0, 0, 2, 0, 0, 0, 3, 0, 1, 0, 2, 1],
    tune: [[0, 24, 12], [12, 25, 4], [16, 29, 10], [26, 25, 6], [32, 31, 12], [44, 30, 4], [48, 25, 16], [64, 36, 8], [72, 31, 8], [80, 37, 8], [88, 32, 8], [96, 34, 6], [102, 33, 2], [104, 30, 8], [112, 35, 16]],
    drums: { low: HIT('X.xX..X.X.xX..Xx'), mid: HIT('....X.......X..X'), tick: HIT('xxxxxxxxxxxxxxxx') },
    form: [['ost', 'drums', 'sub', 'brass'], ['ost', 'drums', 'sub', 'brass', 'tune', 'choir'], ['drums', 'sub', 'choir', 'pad'], ['ost', 'drums', 'sub', 'brass', 'tune', 'choir']],
  },
};
