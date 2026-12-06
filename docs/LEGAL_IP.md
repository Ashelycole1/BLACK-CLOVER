# Legal and IP (not legal advice)

## Position
Clover Arena is a **non-commercial Black Clover fan game**. Black Clover, its characters, names, story and
designs belong to Yūki Tabata, Shueisha and Studio Pierrot. This project is not affiliated with or endorsed by them.
Decision (2026-12-06): we chose a straight fan game over an original world. That means it can **never be sold**.

## Rules
1. **Never monetize**: no sales, ads, donations tied to the game, paid builds, or store listings.
2. **No ripped or traced assets**: no manga panels, anime frames, official art, logos, music, voice clips or sound effects.
   We model, draw and compose everything ourselves (or use CC0/licensed generic assets).
   Don't use AI tools to imitate official art.
3. **No official logo or title treatment.** The title is "Clover Arena", with the subtitle "a Black Clover fan game".
4. **Dialogue is ours.** Write new lines in character. Don't transcribe the manga or anime. A few short iconic catchphrases are fine as homage.
5. **Show the disclaimer** on the title screen and in the README:
   "Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha. Not affiliated with or endorsed by the rights holders."
6. **Share privately or as an open-source portfolio piece.** If the rights holders ask, take it down immediately.
7. Every third-party asset gets its licence recorded in `assets/CREDITS.md`, with attribution as required.
8. Wiki research (`research/`) comes from the Black Clover Fandom wiki (CC BY-SA). It is used for **facts only**.
   The raw text stays in `research/` (git-ignored), and no wiki text ships in the game.
9. Code licence: MIT for our code only. The licence doesn't cover Black Clover IP.

## Path to something sellable (if ever)
You would need to reskin: original world, names and story. The old original-world outline (Kingdom of Ziwa) is in
git history if you need it. Get a proper legal review first.

## Third-party libraries
three.js (MIT), Vite (MIT), ws (MIT). Audit licences with `npx license-checker`.

## Privacy
No analytics, accounts or server-side data. If telemetry is ever added, make it opt-in and document it.
