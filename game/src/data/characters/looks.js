// Character "looks" specs. Heights, hair/eye colours and outfits come from research/CHARACTER_DESIGNS.md
// (regenerate: python research/scripts/fetch_appearance.py). Colours/proportions are OUR interpretation.
// Thugs and rogue mages are game additions (generic enemies), not canon characters.

const BLACK_BULL_ROBE = { color: 0x141418, emblem: 0xd4af37, length: 0.5 };
const GOLDEN_DAWN_ROBE = { color: 0xeeeae0, emblem: 0xd4af37, length: 0.55 };

export const LOOKS = {
  asta: {
    name: 'Asta', height: 1.55, skin: 0xe8b48a, eyes: 0x1fa35b, browAngle: 0.28,
    hair: { style: 'crop', color: 0x9a9ea6 }, headband: 0x15151a,
    face: { eyeSize: 1.15, eyeShape: 'round', mouth: 'grin', brow: 0.34 },
    build: { shoulder: 1.08, muscle: 1.2, head: 1.24 },
    outfit: { shirt: 0xf2efe6, vNeck: true, jacket: 0x2a3550, sleeve: 'elbow', pants: 0x2b2b30, boots: 0x5a3b25,
      bootTop: 0.3, robe: BLACK_BULL_ROBE },
    weapon: { id: 'rivenward', scale: 0.9, stance: 'sword' },
  },
  yuno: {
    name: 'Yuno', height: 1.72, skin: 0xf0c9a5, eyes: 0xd9a520, browAngle: 0.08,
    hair: { style: 'layered', color: 0x1a1a22 },
    face: { eyeSize: 1.0, eyeShape: 'sharp', mouth: 'flat', brow: 0.06 },
    build: { shoulder: 0.98, muscle: 0.95 },
    outfit: { shirt: 0x16161c, highCollar: 0x16161c, sleeve: 'long', pants: 0xb08a5a, socks: 0x26262b, sockTop: 0.44, boots: 0x3d2a1e,
      bootTop: 0.3, robe: GOLDEN_DAWN_ROBE },
  },
  noelle: {
    name: 'Noelle Silva', height: 1.61, skin: 0xf6d6c0, eyes: 0xe0679a, browAngle: 0.12,
    hair: { style: 'long', color: 0xd9dde6 },
    face: { eyeSize: 1.2, eyeShape: 'round', mouth: 'smirk', brow: 0.14, lashes: true },
    build: { shoulder: 0.9, muscle: 0.82, hip: 1.05, head: 1.2 },
    outfit: { shirt: 0x6b3d8f, jacket: 0xc5c9d2, sleeve: 'long', pants: 0x6b3d8f, legs: 0xf6d6c0, socks: 0xc5c9d2,
      sockTop: 0.46, boots: 0x8a6a4a, bootTop: 0.12, belt: 0x6b4a2e, bracelet: 0xc0c4cc, robe: BLACK_BULL_ROBE },
  },
  yami: {
    name: 'Yami Sukehiro', height: 1.83, skin: 0xd9a77e, eyes: 0x8a8f96, browAngle: 0.2, stubble: 0x9b7a5f,
    hair: { style: 'swept', color: 0x17171c },
    face: { eyeSize: 0.95, eyeShape: 'narrow', mouth: 'smirk', brow: 0.18 },
    build: { shoulder: 1.12, muscle: 1.22, head: 1.1 },
    outfit: { shirt: 0xf1efe9, sleeve: 'none', pants: 0x1a1a1e, boots: 0x111114, bootTop: 0.42, belt: 0x2a2018 },
  },
  revchi: {
    name: 'Revchi Salik', lod: 'hero', height: 1.76, skin: 0xe3bc98, eyes: 0x8b9096, browAngle: 0.3,
    hair: { style: 'shoulder', color: 0x15151b },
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
  // ---- Hage townsfolk (Chapter 1 ambience). Sister Lily is canon; the villagers are generic extras. ----
  lily: {
    name: 'Sister Lily', height: 1.62, skin: 0xf3d2bc, eyes: 0x3f7fc4, browAngle: 0.08,
    hair: { style: 'hood', color: 0x232a4a }, face: { eyeSize: 1.15, eyeShape: 'round', mouth: 'smirk', brow: 0.06, lashes: true },
    build: { shoulder: 0.88, muscle: 0.8, hip: 1.05, head: 1.18 },
    outfit: { shirt: 0x232a4a, sleeve: 'long', pants: 0x232a4a, boots: 0x1a1a22, bootTop: 0.2, belt: 0xe8e2d4,
      robe: { color: 0x1d2340, length: 1.0, flare: 0.42, thetaStart: Math.PI * 0.15, theta: Math.PI * 1.7 } },
  },
  villagerMan: {
    name: 'Farmer', height: 1.74, skin: 0xd09a70, eyes: 0x5a4632, browAngle: 0.15,
    hair: { style: 'buzz', color: 0x6b4a2e }, face: { eyeSize: 0.9, eyeShape: 'narrow', mouth: 'flat', brow: 0.15 }, stubble: 0x8a6448,
    build: { shoulder: 1.05, muscle: 1.05 },
    outfit: { shirt: 0xb8a37a, sleeve: 'short', pants: 0x5b4a33, boots: 0x3b2a1d, bootTop: 0.28, belt: 0x3b2a1d },
  },
  villagerWoman: {
    name: 'Villager', height: 1.6, skin: 0xe8bf9a, eyes: 0x4a7a3a, browAngle: 0.1,
    hair: { style: 'shoulder', color: 0x8a4b2a }, face: { eyeSize: 1.05, eyeShape: 'round', mouth: 'smirk', brow: 0.1, lashes: true },
    build: { shoulder: 0.88, muscle: 0.8, hip: 1.08 },
    outfit: { shirt: 0x7d3b3b, sleeve: 'long', pants: 0x6b5a45, boots: 0x3b2a1d, bootTop: 0.25, belt: 0xd9c9a0 },
  },
  orphanBoy: {
    name: 'Orphan', height: 1.15, skin: 0xe2b28c, eyes: 0x6a4a2a, browAngle: 0.2,
    hair: { style: 'crop', color: 0x5a3b22 }, face: { eyeSize: 1.25, eyeShape: 'round', mouth: 'grin', brow: 0.2 },
    build: { shoulder: 0.9, muscle: 0.85, head: 1.35 },
    outfit: { shirt: 0xc9b98f, sleeve: 'short', pants: 0x4b5a6b, boots: 0x3b2a1d, bootTop: 0.22 },
  },
  orphanGirl: {
    name: 'Orphan', height: 1.1, skin: 0xf0c8a8, eyes: 0x8a5a9a, browAngle: 0.1,
    hair: { style: 'long', color: 0xd9a35a }, face: { eyeSize: 1.3, eyeShape: 'round', mouth: 'open', brow: 0.1, lashes: true },
    build: { shoulder: 0.85, muscle: 0.8, head: 1.38 },
    outfit: { shirt: 0x8fb4c9, sleeve: 'short', pants: 0x8fb4c9, legs: 0xf0c8a8, boots: 0x6b4a2e, bootTop: 0.15 },
  },
  // ---- Chapter 2: The Entrance Exam ----
  sekke: { // research: 175 cm, lean, blond hair combed back with a black hairband, green eyes; grey shirt, dark grey vest,
           // white trousers, black high boots, magenta long-sleeved coat
    name: 'Sekke Bronzazza', lod: 'hero', height: 1.75, skin: 0xedc9a8, eyes: 0x3f9a4a, browAngle: 0.22, headband: 0x18181c,
    hair: { style: 'slick', color: 0xe8c860 }, face: { eyeSize: 0.95, eyeShape: 'sharp', mouth: 'smirk', brow: 0.22 },
    build: { shoulder: 0.96, muscle: 0.9 },
    outfit: { shirt: 0x8a8d93, jacket: 0x4a4c52, vNeck: true, sleeve: 'long', pants: 0xeeeae2, boots: 0x15151a, bootTop: 0.42, belt: 0xc9a46a,
      robe: { color: 0xb2357a, length: 0.95, flare: 0.4, thetaStart: Math.PI * 0.2, theta: Math.PI * 1.6 } },
  },
  // ---- Chapter 3: First Mission (Sosshi) ----
  magna: { // research: lean, light-grey hair on top, black at the sides, blue shades, navy leather jacket over white shirt
    name: 'Magna Swing', height: 1.74, skin: 0xe6b893, eyes: 0x6a4a2a, browAngle: 0.32,
    hair: { style: 'swept', color: 0xb9bcc2 }, face: { eyeSize: 0.95, eyeShape: 'narrow', mouth: 'grin', brow: 0.32 },
    build: { shoulder: 1.02, muscle: 1.0 },
    outfit: { shirt: 0xf0ede6, jacket: 0x22304a, sleeve: 'long', pants: 0x22304a, boots: 0x15151a, bootTop: 0.3, gloves: 0x18181c,
      belt: 0x3a2a1d, robe: { color: 0x141418, emblem: 0xd4af37, length: 0.5 } },
    weapon: null,
  },
  heath: { // research: 187 cm, slender, grey hair combed back, scar across the face, light-blue knee-length shirt with a short chest cape
    name: 'Heath Graice', lod: 'hero', height: 1.87, skin: 0xe9cdb5, eyes: 0x8a9aa6, browAngle: 0.34, scar: true,
    hair: { style: 'slick', color: 0x9aa0a8 }, face: { eyeSize: 0.85, eyeShape: 'sharp', mouth: 'flat', brow: 0.36 },
    build: { shoulder: 0.98, muscle: 0.9 },
    outfit: { shirt: 0x9cc8e6, sleeve: 'elbow', pants: 0x2c3a4c, boots: 0x1a2230, bootTop: 0.34, belt: 0x2c3a4c,
      robe: { color: 0x7fb0d4, length: 0.32, flare: 0.28, thetaStart: Math.PI * 0.65, theta: Math.PI * 0.7 } },
  },
};
