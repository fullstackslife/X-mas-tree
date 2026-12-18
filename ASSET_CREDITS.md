# Asset Credits Log

ElevenLabs budget cap: **10,000 credits**. Images used the Cursor image tool (not ElevenLabs).

## Images (Cursor GenerateImage, 0 ElevenLabs credits)

| Asset | Notes |
| --- | --- |
| baubles-sheet (v2) | 12 baubles sprite sheet, solid white bg |
| specialty-sheet (v2) | 12 specialty ornaments sprite sheet |
| extras-sheet (v2) | toppers, garland, presents sprite sheet |
| tree-fraser / snowy / pencil / pink / charlie (v2) | 5 tree PNGs |
| bg-cozy, bg-snowy | 2 backgrounds |
| v1 sheets discarded | checkerboard baked into pixels; regenerated |

Sliced via `scripts/slice-assets.mjs` into `src/assets/` + `manifest.json`.

## ElevenLabs audio

| File | Prompt | Model | Credits |
| --- | --- | --- | --- |
| ornament-pop.mp3 | Short crisp ornament pop soft glass click | eleven_text_to_sound_v3 | 1.67 |
| bell-jingle.mp3 | Short bright Christmas bell jingle soft chime | eleven_text_to_sound_v3 | 2.00 |
| light-chime.mp3 | Tiny soft twinkle chime sparkle ping | eleven_text_to_sound_v3 | 1.67 |
| present-thud.mp3 | Soft cardboard present box thud on floor | eleven_text_to_sound_v3 | 1.33 |
| export-success.mp3 | Short happy success chime soft bells | eleven_text_to_sound_v3 | 2.50 |
| cozy-music.mp3 | Cozy Christmas music bed soft bells warm pads gentle cheerful loop no vocals | eleven_music_v2_5 | 149.97 |
| elf-giggle.mp3 | Short cute mischievous elf giggle soft playful | eleven_text_to_sound_v3 | 1.67 |

### Elf addon images (Cursor GenerateImage, 0 ElevenLabs credits)

| Asset | Notes |
| --- | --- |
| elf-on-shelf | Elf sitting on wooden shelf plank |
| elf-poses-sheet | 4 poses: sitting, peeking, upside down, standing |

## Running total

| Category | Credits |
| --- | --- |
| Images | 0 (not ElevenLabs) |
| SFX (6) | 10.84 |
| Music (1) | 149.97 |
| **Total** | **160.81** |

Under budget (10,000). Nothing remaining to generate.

### Tree alpha fix (2026-12-18)

Snowy Flocked + Pink Tinsel regenerated on solid magenta `#FF00FF` chroma key. `slice-assets.mjs` now uses per-tree keying (chroma vs white) + interior hole fill. `scripts/check-tree-alpha.mjs` gates CI.
