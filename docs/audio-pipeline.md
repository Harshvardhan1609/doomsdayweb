# SINVERSE DOOMSDAY — Original Audio Pipeline Specification

All audio in SINVERSE DOOMSDAY is **original-only** and **muted by default**. No commercial film soundtracks, publisher audio, or unattributed stock music is permitted.

## 1. Web Audio Slots (`public/audio/audio-manifest.json`)
| Slot Key | Intended Composition | Playback Rules |
|---|---|---|
| `ambient` | Low modal choir pad + stone hall wind + subtle distant tabla/dhol pulse | Starts ONLY after explicit user interaction unmutes audio; seamless loop (`<= 800 KB` Ogg/Opus or MP3) |
| `glassChime` | Soft emerald crystalline chime | **Disabled on hover by default**; subtle velocity cap |
| `steelClick` | Architectural brushed steel click | Crisp UI button press (`< 120 ms`) |
| `risingShimmer` | Ascending emerald chord shimmer | Plays on Map Restore / protocol scan confirmation |
| `nullSubGlitch` | Sub-bass drop + reverse glitch sweep | Coupled strictly to `triggerNullGlitch()` (`<= 600 ms`, never during form entry) |

## 2. Composer Handoff Status
- Manager implemented in `lib/world/audio.ts` (`getWorldAudioManager()`).
- Original audio stem files are **not yet delivered** (`"file": null` in `public/audio/audio-manifest.json`); manager operates safely as a muted manifest-driven controller until composer deliverables pass licence verification.
