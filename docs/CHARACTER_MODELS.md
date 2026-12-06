# Character models: getting the anime look

Code-built bodies (`game/src/characters/humanoid.js`) are the fallback. Anime-quality characters are sculpted by
hand, so the game loads **VRM** models (VRoid Studio's format) and drives them with our animations automatically.

## How it works
1. Put a file at `game/public/models/<id>.vrm`. Ids: `asta`, `yuno`, `noelle`, `yami`, `revchi`.
2. `characters/factory.js` finds it, and `characters/vrmCharacter.js` loads it, scales it to the canon height and retargets our
   procedural animation (T-pose rest -> our arms-down bind pose). The Demon-Slayer Sword goes in the right hand.
3. If there's no file, or loading fails, the procedural model is used. Nothing else changes.
Currently the player (Asta) and the Character Codex use VRMs. Enemies stay procedural until VRM cloning is added.

## Route A: make them in VRoid Studio (recommended, free)
VRoid Studio is available on Steam or from vroid.com. Each character takes about an hour. Export: *File > Export > VRM (VRM 1.0 or 0.0)*,
textures 1024 px max, polygon reduction on (our budget is about 30k tris per character on the HD 520).
Then work from the build sheets below. They come from `research/CHARACTER_DESIGNS.md` (regenerate with `npm run research`).

### Asta (155 cm)
- **Body:** short, very muscular (VRoid: height slider low, shoulder and arm width up, neck thick).
- **Hair:** grey (#9A9EA6), messy and spiky, bangs over the forehead, **one strand sticking straight up from the crown**.
- **Eyes:** emerald green (#1FA35B), big and determined. Brows angled down toward the centre.
- **Outfit:** white V-neck tunic, dark blue jacket with **elbow-length sleeves**, dark trousers, brown boots.
- **Headband:** black, with the gold Black Bull insignia at the front.
- **Robe:** short black Black Bull half-cape with hood, gold clasp.
- **Scars:** many small training scars (optional texture work).

### Yuno (172 cm)
- **Body:** lean, average height.
- **Hair:** messy black. **Eyes:** gold.
- **Outfit:** black high-collar long-sleeve shirt, light brown trousers cut below the knee, two crossed brown belts,
  dark socks and boots. **Necklace:** gold chain with a blue stone.
- **Robe:** white and gold Golden Dawn robe.

### Noelle Silva (161 cm)
- **Body:** slender.
- **Hair:** long silver **twin tails**, centre bangs. **Eyes:** pink.
- **Outfit:** short sleeveless purple dress under a silver blazer, brown belt with a pouch, silver leg warmers with gold cuffs,
  sandals, silver bracelet on the left wrist, purple cross earrings.
- **Robe:** Black Bull robe.

### Yami Sukehiro (183 cm)
- **Body:** tall, very muscular.
- **Hair:** medium-length black hair combed back messily. **Eyes:** grey. Stubble beard and moustache.
- **Outfit:** white A-shirt (tank top), black trousers, belts (grimoire holder), black high boots, katana.

### Revchi Salik (176 cm, Chapter 1 boss)
- **Body:** tall, lean.
- **Hair:** messy, wavy, long black. **Eyes:** grey.
- **Outfit:** black full-body suit, belts for his chains, black strapped boots, **dark red cloak buttoned at the right shoulder**.

## Route B: use fan-made VRMs
Search [VRoid Hub](https://hub.vroid.com) (tag `#Black_Clover`) and use **Filter by conditions of use**. Check every licence:
- **Avatar use: Allow** is required to use it in the game.
- **Redistribution: Do not allow** (the common case) means it can be used locally and in recorded videos, but it must
  **never be committed or deployed**. `game/public/models/*.vrm` is git-ignored for this reason.
- **Attribution: Required** means you add the creator to `assets/CREDITS.md` and to the video descriptions.
- **Alterations: Do not allow** is fine: we don't modify the file, only animate it.

Example found on 2026-12-06: "Asta" by nouchcka (VRM 0.0). Avatar use is allowed; redistribution and alterations are not;
attribution is required. To use it: sign in with pixiv, press *Use this model*, download, save as `game/public/models/asta.vrm`, then credit nouchcka.

## Route C: Blender or a commissioned artist
For the best quality, export a humanoid VRM (VRM add-on for Blender) or ask for one. The same loader handles it.

## Rules (docs/LEGAL_IP.md)
Never rip models from the anime or official games. Don't trace official art or have AI imitate it. Keep it non-commercial.
