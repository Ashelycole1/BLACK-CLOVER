// Character "looks" specs. Heights, hair/eye colours and outfits come from research/CHARACTER_DESIGNS.md
// (regenerate: python research/scripts/fetch_appearance.py). Colours/proportions are OUR interpretation.
// Thugs and rogue mages are game additions (generic enemies), not canon characters.

const BLACK_BULL_ROBE = { color: 0x141418, emblem: 0xd4af37, length: 0.5 };
const GOLDEN_DAWN_ROBE = { color: 0xeeeae0, emblem: 0xd4af37, length: 0.55 };

export const LOOKS = {
  asta: {
    name: 'Asta', height: 1.55, skin: 0xe8b48a, eyes: 0x1fa35b, browAngle: 0.28,
    hair: { style: 'asta', color: 0x9a9ea6 }, headband: 0x15151a,
    face: { eyeSize: 1.15, eyeShape: 'round', mouth: 'grin', brow: 0.34 },
    build: { shoulder: 1.08, muscle: 1.2, head: 1.24 },
    outfit: { shirt: 0xf2efe6, vNeck: true, jacket: 0x2a3550, sleeve: 'elbow', pants: 0x2b2b30, boots: 0x5a3b25,
      bootTop: 0.3, robe: BLACK_BULL_ROBE },
    weapon: { id: 'demonSlayer', scale: 1 },
  },
  yuno: {
    name: 'Yuno', height: 1.72, skin: 0xf0c9a5, eyes: 0xd9a520, browAngle: 0.08,
    hair: { style: 'yuno', color: 0x1a1a22 },
    face: { eyeSize: 1.0, eyeShape: 'sharp', mouth: 'flat', brow: 0.06 },
    build: { shoulder: 0.98, muscle: 0.95 },
    outfit: { shirt: 0x16161c, highCollar: 0x16161c, sleeve: 'long', pants: 0xb08a5a, socks: 0x26262b, sockTop: 0.44, boots: 0x3d2a1e,
      bootTop: 0.3, robe: GOLDEN_DAWN_ROBE },
  },
  noelle: {
    name: 'Noelle Silva', height: 1.61, skin: 0xf6d6c0, eyes: 0xe0679a, browAngle: 0.12,
    hair: { style: 'noelle', color: 0xd9dde6 },
    face: { eyeSize: 1.2, eyeShape: 'round', mouth: 'smirk', brow: 0.14, lashes: true },
    build: { shoulder: 0.9, muscle: 0.82, hip: 1.05, head: 1.2 },
    outfit: { shirt: 0x6b3d8f, jacket: 0xc5c9d2, sleeve: 'long', pants: 0x6b3d8f, legs: 0xf6d6c0, socks: 0xc5c9d2,
      sockTop: 0.46, boots: 0x8a6a4a, bootTop: 0.12, belt: 0x6b4a2e, bracelet: 0xc0c4cc, robe: BLACK_BULL_ROBE },
  },
  yami: {
    name: 'Yami Sukehiro', height: 1.83, skin: 0xd9a77e, eyes: 0x8a8f96, browAngle: 0.2, stubble: 0x9b7a5f,
    hair: { style: 'yami', color: 0x17171c },
    face: { eyeSize: 0.95, eyeShape: 'narrow', mouth: 'smirk', brow: 0.18 },
    build: { shoulder: 1.12, muscle: 1.22, head: 1.1 },
    outfit: { shirt: 0xf1efe9, sleeve: 'none', pants: 0x1a1a1e, boots: 0x111114, bootTop: 0.42, belt: 0x2a2018 },
  },
  revchi: {
    name: 'Revchi Salik', height: 1.76, skin: 0xe3bc98, eyes: 0x8b9096, browAngle: 0.3,
    hair: { style: 'revchi', color: 0x15151b },
    face: { eyeSize: 0.95, eyeShape: 'sharp', mouth: 'smirk', brow: 0.32, tired: true },
    build: { shoulder: 1.0, muscle: 0.95 },
    outfit: { shirt: 0x18181c, sleeve: 'long', pants: 0x18181c, boots: 0x101013, bootTop: 0.36, belt: 0x4a3a2a,
      robe: { color: 0x6e1f22, length: 0.85, flare: 0.36, thetaStart: Math.PI * 0.55, theta: Math.PI * 1.5 } },
    weapon: { id: 'chain', scale: 1.2 },
  },
  thug: {
    name: 'Hired Thug', height: 1.8, skin: 0xc9956b, eyes: 0x4a3a2a, browAngle: 0.35,
    hair: { style: 'buzz', color: 0x2a211b }, stubble: 0x8a6448,
    face: { eyeSize: 0.85, eyeShape: 'narrow', mouth: 'flat', brow: 0.4 },
    build: { shoulder: 1.18, muscle: 1.3 },
    outfit: { shirt: 0x7a5a3a, sleeve: 'short', pants: 0x3d3a33, boots: 0x2c2018, bootTop: 0.3, belt: 0x241a12 },
  },
  rogueMage: {
    name: 'Rogue Mage', height: 1.7, skin: 0xd8b08c, eyes: 0x9b59d0, browAngle: 0.25,
    hair: { style: 'hood', color: 0x3a2350 },
    face: { eyeSize: 0.95, eyeShape: 'sharp', mouth: 'flat', brow: 0.3 },
    build: { shoulder: 0.92, muscle: 0.85 },
    outfit: { shirt: 0x3a2350, sleeve: 'long', pants: 0x26202e, boots: 0x1d1820, bootTop: 0.3, belt: 0x5a4632,
      robe: { color: 0x2d1b40, length: 0.95, flare: 0.42, thetaStart: Math.PI * 0.2, theta: Math.PI * 1.6 } },
  },
};
