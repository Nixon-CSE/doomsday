# Brand

| File | Size | Use |
|---|---|---|
| `doomsday-cover.png` | 1920 × 1080 | Cover image: the showcase banner, the README header, the video's title card |
| `doomsday-logo.png` | square | Project logo: the ETHGlobal showcase, GitHub, the Nexus favicon. Replace it with the photoreal "D" monogram downloaded from Canva (below) |

## The idea

**The Doomsday Clock strikes Midnight, the state where it halts the market.**
- **Cover:** a gothic throne hall lit by green stained glass and braziers, with the Clock as its rose window, hand at 12. Sparks rush up the stairs and pile up at a line of gold: the herd, stopped by the circuit breaker.
- **Logo:** a "D" in a forged ring. Its stained-glass counter is a clock face, and the hand rises from the hub through the ring to 12.

**The mood follows the campaign for the film *Avengers: Doomsday* (Dec 2026):**
- green light through stained glass, with gold;
- a throne room with braziers and runes;
- a chrome, wide-spaced title and a film-poster billing block.

**It uses none of the film's marks:** no Avengers logo, title lettering, characters, masks or slogans. Only Marvel can license those, and the project bans Marvel names.

## How they were made

**The cover:**
- The hall (`src/cover-art.png`) was generated in Canva from our written prompt and exported at 1920 × 1080.
- The type is set over it in `src/cover.html`.
- Every credit in its billing block is something that runs in the project.

**The logo:**
- We drew the exact geometry first (`src/monogram.py`; the alternative clock emblem is `src/emblem.py`), so the hand is exactly at 12.
- Canva then restyled that guide as photoreal metal and glass.
- In Canva: the [D monogram](https://www.canva.com/M/MAHc1Zz5viI) and the [clock emblem](https://www.canva.com/M/MAHc1Q52c8g) alternative.

## Type

All three are open-licence Google Fonts:

| Use | Font |
|---|---|
| Title | Michroma, a wide extended sans with 0.2 em tracking: chrome face, extruded depth, brushed grain, bevel, a green bloom and a flare |
| Subtitle | Cinzel ExtraBold, Roman capitals, gold |
| Tagline and billing block | Antonio, a thin condensed face like a film poster's credits |

## Palette

| Role | Hex |
|---|---|
| Emerald glass | `#2ccf72` `#169a55` `#0a5130` |
| Gold | `#fff1c4` `#e2b75a` `#9c6f22` |
| Chrome | `#ffffff` `#dfe7e2` `#7f8c84` `#1e2622` |
| Midnight glow | `#59ff9a` `#9dffc2` |

## Regenerating

```bash
(cd brand/src && python3 -m http.server 4320)
```

Then screenshot the right element in a browser:
- **The cover:** `#cover` on `http://localhost:4320/cover.html`, with a 1920 × 1080 viewport.
- **The logo guides:** `python3 brand/src/monogram.py > brand/src/monogram.svg`, then screenshot `#m` on `guide.html` at 1024 × 1024.
