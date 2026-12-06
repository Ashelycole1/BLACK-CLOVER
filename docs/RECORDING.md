# Recording sessions (devlog / YouTube / TikTok / X)

Every build session gets a clip. Videos are saved locally in `recordings/` (git-ignored) and logged in `docs/DEVLOG.md`.

## In-game recorder
| Action | How |
|--------|-----|
| Start/stop a recording | **F9** |
| Screenshot (PNG) | **F8** |
| Auto-record from load until the results screen | `http://localhost:5173/?record` |
| Hands-free demo (autopilot plays Chapter 1) | `?demo` (add `&god` so it always reaches the boss) |
| Fixed-length clip | `?demo&god&record=60` (seconds) |

With `npm run dev`, files are written straight into `recordings/` (`session-<time>.webm`, `demo-<time>.webm`, `shot-<time>.png`).
In a production build they download through the browser instead.

**Note:** the recorder captures the 3D canvas, so the DOM HUD and dialogue boxes are not in it (clean cinematic footage).
For footage with the HUD, use **Windows Game Bar** (Win+Alt+R) or OBS Studio, both free.

## Platform tips
- **YouTube:** WebM uploads directly. 16:9, 30-90 s devlogs; title "Black Clover fan game devlog #N".
- **TikTok / Shorts / Reels:** 9:16 vertical. Crop in CapCut (installed on this PC) or record with the browser window resized to portrait.
- **X:** convert WebM to MP4 first (CapCut, or `ffmpeg -i clip.webm -c:v libx264 -pix_fmt yuv420p clip.mp4`).

## Required in every post (docs/LEGAL_IP.md)
- "Fan-made, non-commercial. Black Clover © Yūki Tabata / Shueisha. Not affiliated."
- Credit any third-party models (for example a VRoid Hub creator, if their model appears).
- **Don't monetize** the videos while they show this fan game. That means no ads, no paid promotions, and no channel monetization on these uploads.
- No anime music or sound clips in the edits (copyright strikes). Use the game's own sound or royalty-free music.
- Link the repo: https://github.com/Ashelycole1/BLACK-CLOVER
