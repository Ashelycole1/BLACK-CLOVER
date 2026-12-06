# UX and Accessibility

## Onboarding (no wall of text)
Teach one mechanic at a time through play: move -> look -> sword -> dodge -> Anti Magic slash (cut a spell) -> gauge -> first skill -> lock-on -> Black Asta.
Tips are delivered by Secre (Nero, the anti-bird) in a small corner bubble.
Each tip appears when needed, once, and is reviewable in the pause menu.

## HUD rules
- Top-left: HP, Stamina, and Anti Magic gauge (Asta) or Mana (mages). Bottom-center: 4 skill slots. Top-right: wave/objective.
- Lock-on reticle on the target with a small enemy HP bar. Hide HUD elements that are full for 3 s (option).
- Everything scales with a UI scale slider (75-150%).
- Damage numbers pooled, capped, toggle-able.

## Menus
Title (with the fan-game disclaimer, see LEGAL_IP.md), Pause (Resume, Settings, Controls, Quit), Settings (Video, Audio, Controls, Accessibility), Game Over / Victory with retry in <= 2 clicks.
Full keyboard + gamepad + phone navigation of menus.

## Accessibility (do these early, cheap now, costly later)
- Fully rebindable controls, no mandatory holds or rapid taps (toggle alternatives).
- Subtitles on by default, size options, speaker names.
- Screen shake, flash intensity, and hit-stop sliders (can go to 0).
- Colorblind-safe: attributes differ by icon shape and VFX shape, not only color. Test with a deuteranopia simulator.
- Difficulty presets (Story/Normal/Challenge) and an "aim/lock-on assist" option.
- No audio-only information; each important sound has a visual cue.
- Photosensitivity: avoid > 3 flashes per second; reduced-effects toggle.
- Minimum text size 16 px at 1280x720.

## Feedback and clarity
- Every action has visual + audio (+ phone rumble) response.
- Cooldown and mana errors give clear feedback (slot shake + "not enough mana" sound), never silent failure.
- Death screen shows what killed you and a one-click retry.

## Performance UX
First load shows a loading bar with tips. Settings include Quality (Low/Med/High), Render scale, FPS cap, and Show FPS.
