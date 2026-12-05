# Doomsday: screens and words

There's one screen, Nexus. A judge should understand it in five seconds with the sound off.

> **Since 5 Dec, the look follows DECISIONS 025 (the Pool)**, which replaced 024 (the Swarm Chamber). The words, the five-second rule and the accessibility rules below still hold. Where this page says no glow, no gradients and no sound, 025 replaces it: the pool glows in the state's colour, red marks Midnight, sound is off until the visitor turns it on, and the state word is always shown.

## Layout (desktop first, works down to a phone)

```
┌───────────────────────────────────────────────────────────────────────────┐
│ DOOMSDAY · the Doomsday Clock for AI stampedes            testnet · drill │
├───────────────────────────┬───────────────────────────────────────────────┤
│                           │  INCURSION METER                              │
│        ( clock face )     │  sell ▓▓▓▓▓▓▓▓░░  4 of 5 agents · 71% value   │
│     11:57 · ECLIPSE       │  buy  ░░░░░░░░░░  0 of 5                      │
│   exits only, paced       │  trips at 3 agents and 50%                    │
│                           │                                               │
├───────────────────────────┴───────────────────────────────────────────────┤
│ TRIBUNAL                                                                  │
│  Judge A (Gemini)   MIRAGE  source never published it · balance unchanged │
│  Judge B (gpt-oss)  MIRAGE  0 of 2 feeds confirm                          │
│  Judge C (Qwen)     pending…                                              │
├───────────────────────────────────────────────────────────────────────────┤
│ LIVE                                                                      │
│  01:42:10  Variant Gamma  sell 400 WHBAR   SEALED · Midnight  [HashScan]  │
│  01:42:08  Variant Beta   sell 250 WHBAR   SETTLED            [HashScan]  │
│  01:42:05  Herald         read paid 0.1¢ by Alpha            [HashScan]  │
└───────────────────────────────────────────────────────────────────────────┘
```

## The clock

- A plain round dial, minute hand only. The distance to 12 is the state:
  - Dawn: 11:45
  - Dusk: 11:53
  - Eclipse: 11:57
  - Midnight: 12:00
- One accent colour, red, used only at Midnight. Dawn and Dusk are neutral, Eclipse is amber.
- Under the dial, two lines: the state name and what it means in plain words ("exits only, paced").
- When it strikes Midnight the dial snaps and holds. No animation loops, no glow, no sound.

## Words we use on screen

Every themed word gets a plain label next to it, every time.

| On screen | Plain meaning |
|---|---|
| Dawn | Normal trading |
| Dusk | Caution: risky trades capped at a quarter |
| Eclipse | Exits only, paced the same for everyone |
| Midnight | Halted: nothing trades |
| Incursion | Agents colliding on the same trade |
| Sealed | Trade refused by the contract |
| Mirage | The Tribunal found the headline was fake |
| Exit Hatch | Owner withdraws, always allowed |

## Tone

- Short, factual and a little dry. "Sealed: Midnight, herd detected." Never "Oops!" or "Something went wrong".
- Numbers always have units and links. If a figure came from a drill, it says "drill" next to it.
- No emoji, no gradients, no stock space art. It should look like a control room, not a game.

## Demo flow (what the video shows)

1. 0:00–0:20. Three real headlines about AI herding and the 2024 HBAR spike.
2. 0:20–0:40. Nexus at Dawn: five agents paying to read the news.
3. 0:40–1:25. The Mirage drill: the herd sells, the third sale trips the meter, the next ones show Sealed with HashScan links.
4. 1:25–1:55. Tribunal verdicts land: Mirage. The halt holds and the agents stand down.
5. 1:55–2:25. The Collapse drill: real drop, Eclipse, a dip-buy is Sealed and an orderly exit settles.
6. 2:25–2:45. The 2x2 table with measured numbers.
7. 2:45–3:00. What's real and what's a drill, and how any agent binds with one vault.

## Accessibility

- The state is never shown by colour alone; the word is always there.
- Font size at least 14 px for body text. The dial keeps working in dark and light mode.
- Every HashScan link has a readable label, not a raw hash.
