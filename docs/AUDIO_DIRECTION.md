# Audio Direction

## Style
Original shonen-anime energy: rock drums and electric guitar for combat, orchestra and brass for heroics,
soft church-village strings and piano for Hage. All music is composed by us or CC0. Never use the anime's OST or opening songs, and don't write close imitations of them.

## Music
| Cue | Mood | Length/loop |
|-----|------|-------------|
| Menu | hopeful, light percussion | 60-90 s loop |
| Exploration/town (Hage) | warm, acoustic | 90 s loop |
| Combat | driving drums, rising layers | 2-3 stems, 8-bar loops |
| Boss (Revchi, Heath...) | heavier, choir pad + guitar | 90 s loop |
| Victory/defeat | stinger | 3-6 s |
Use stems: base percussion always on, add strings/brass when enemies >= 3 or boss phase 2.

## SFX list (slice)
Footsteps (3 surfaces), heavy sword whoosh x3, sword hit, Anti Magic slash (spell shatter), Bull Thrust, Black Hurricane,
Black Meteorite slam, Black Asta on/off, gauge full, dodge, jump/land, 4 mage spell casts, 4 impacts,
mana empty, backlash, chain rattle (Revchi), hurt, death, UI hover/click/confirm/back, pickup, wave start, boss intro.
Each SFX has 2-3 variations; randomize pitch +-5%.

## Technical rules
- WebAudio, one master + music + sfx + ui buses; volume sliders persist to localStorage.
- Pool voices (max 16 concurrent SFX). Drop lowest-priority sounds first.
- Compressed assets: .ogg (Vorbis/Opus) for music, small .ogg/.wav for SFX. Total audio < 40 MB.
- Unlock audio on the first user gesture. Mute when tab hidden.
- Positional audio only for enemies/spells (PannerNode, simple rolloff); UI and music are non-positional.
- Mix target: music -18 LUFS equivalent, SFX peak under music, dialogue priority ducks music by 6 dB.

## Sources
Own recordings/synth, CC0 libraries (record in `assets/CREDITS.md`). Verify licences for every file.
