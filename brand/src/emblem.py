"""
Doomsday's emblem: a gothic rose window that is also the Doomsday Clock's dial, its minute hand at
12, Midnight. Green light through stained glass, an iron bezel, notched minute marks. Original art:
written as geometry here so it can be regenerated and tuned.

    python3 brand/src/emblem.py > brand/src/emblem.svg
"""

from math import cos, radians, sin

C = 256  # centre of a 512 x 512 canvas


def pt(r: float, deg: float) -> tuple[float, float]:
    """A point at radius r and clock angle deg (0 at 12 o'clock, clockwise)."""
    a = radians(deg - 90)
    return (round(C + r * cos(a), 2), round(C + r * sin(a), 2))


def wedge(r1: float, r2: float, a0: float, a1: float) -> str:
    (x0, y0), (x1, y1) = pt(r1, a0), pt(r2, a0)
    (x2, y2), (x3, y3) = pt(r2, a1), pt(r1, a1)
    return f"M{x0} {y0}L{x1} {y1}A{r2} {r2} 0 0 1 {x2} {y2}L{x3} {y3}A{r1} {r1} 0 0 0 {x0} {y0}Z"


def local(r: float, x: float, deg: float) -> tuple[float, float]:
    """A point r out along the spoke at clock angle deg, then x across it (positive = clockwise)."""
    a = radians(deg - 90)
    return (round(C + r * cos(a) - x * sin(a), 2), round(C + r * sin(a) + x * cos(a), 2))


def lancet(r_base: float, r_tip: float, deg: float, half_w: float) -> str:
    """A pointed gothic window with parallel sides, standing on the ring at r_base, its point at r_tip.
    The head is an equilateral arch: two arcs with a radius equal to the span, each centred on the
    opposite jamb, so they leave the jambs tangent and meet in a point."""
    span = 2 * half_w
    spring = r_tip - half_w * 3**0.5  # the height of an equilateral arch above its springing line
    bl, br = local(r_base, -half_w, deg), local(r_base, half_w, deg)
    sl, sr = local(spring, -half_w, deg), local(spring, half_w, deg)
    tip = local(r_tip, 0, deg)
    return (
        f"M{bl[0]} {bl[1]}L{sl[0]} {sl[1]}A{span} {span} 0 0 1 {tip[0]} {tip[1]}"
        f"A{span} {span} 0 0 1 {sr[0]} {sr[1]}L{br[0]} {br[1]}Z"
    )


def circle(r: float, deg: float, radius: float) -> str:
    x, y = pt(r, deg)
    return f"M{x - radius} {y}a{radius} {radius} 0 1 0 {2 * radius} 0a{radius} {radius} 0 1 0 {-2 * radius} 0Z"


# Stained glass: emerald, muted olive and gold (the palette the film's campaign uses), brighter
# towards the light at the centre.
GLASS = ["url(#glassA)", "url(#glassB)", "url(#glassC)", "url(#glassGold)"]

out = []
o = out.append
o('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">')
o("""<defs>
  <radialGradient id="stone" cx="50%" cy="50%" r="50%">
    <stop offset="0" stop-color="#1d2a22"/><stop offset=".6" stop-color="#121915"/><stop offset="1" stop-color="#0a0e0c"/>
  </radialGradient>
  <radialGradient id="glassA" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="200">
    <stop offset=".25" stop-color="#b9ffd2"/><stop offset=".55" stop-color="#2ccf72"/><stop offset="1" stop-color="#0a5130"/>
  </radialGradient>
  <radialGradient id="glassB" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="200">
    <stop offset=".25" stop-color="#c9e4a8"/><stop offset=".55" stop-color="#6f8550"/><stop offset="1" stop-color="#2c3823"/>
  </radialGradient>
  <radialGradient id="glassC" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="200">
    <stop offset=".25" stop-color="#a6f7c4"/><stop offset=".55" stop-color="#169a55"/><stop offset="1" stop-color="#073a22"/>
  </radialGradient>
  <radialGradient id="glassGold" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="200">
    <stop offset=".3" stop-color="#ffe7a3"/><stop offset=".65" stop-color="#d9a034"/><stop offset="1" stop-color="#6e4a12"/>
  </radialGradient>
  <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="512" y2="512">
    <stop offset="0" stop-color="#f4dc8f"/><stop offset=".3" stop-color="#c99a3a"/><stop offset=".55" stop-color="#8a6420"/><stop offset=".8" stop-color="#d9b45e"/><stop offset="1" stop-color="#9c7428"/>
  </linearGradient>
  <linearGradient id="iron" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#646e66"/><stop offset=".2" stop-color="#2b312d"/><stop offset=".5" stop-color="#111412"/>
    <stop offset=".75" stop-color="#3a423c"/><stop offset="1" stop-color="#0c0f0d"/>
  </linearGradient>
  <linearGradient id="blade" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0b0e0c"/><stop offset=".42" stop-color="#3b443e"/><stop offset=".5" stop-color="#aeb8b0"/><stop offset=".58" stop-color="#2a312c"/><stop offset="1" stop-color="#070908"/>
  </linearGradient>
  <radialGradient id="boss" cx="40%" cy="35%" r="70%">
    <stop offset="0" stop-color="#aab3ab"/><stop offset=".5" stop-color="#3b433d"/><stop offset="1" stop-color="#121513"/>
  </radialGradient>
  <filter id="bloom" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="9"/></filter>
  <filter id="hammered" x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="7" result="n"/>
    <feColorMatrix in="n" type="matrix" values="0 0 0 0 .5  0 0 0 0 .55  0 0 0 0 .5  0 0 0 .55 -.1"/>
    <feComposite in2="SourceGraphic" operator="in"/>
  </filter>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
</defs>""")

# Stone tracery behind the glass, as in a real rose window: dark, so only the glass glows.
o('<circle cx="256" cy="256" r="206" fill="url(#stone)"/>')
o('<circle cx="256" cy="256" r="206" fill="#fff" filter="url(#hammered)" opacity=".12"/>')

glass = []
# Inner rosette: 12 panes, emerald and olive in turn.
for i in range(12):
    glass.append((wedge(52, 112, i * 30 - 15, i * 30 + 15), GLASS[0] if i % 2 else GLASS[1]))
# Outer ring: a slim lancet on every hour, split by a mullion, and a round oculus between hours.
for i in range(12):
    glass.append((lancet(122, 199, i * 30, 15), GLASS[2]))
    glass.append((circle(176, i * 30 + 15, 15), GLASS[3]))
    glass.append((lancet(122, 152, i * 30 + 15, 7), GLASS[0]))
glass_svg = "".join(f'<path d="{d}" fill="{f}"/>' for d, f in glass)
o(f'<g opacity=".8" filter="url(#bloom)">{glass_svg}</g>')
o(f'<g stroke="#070a08" stroke-width="5" stroke-linejoin="round">{glass_svg}</g>')

# Mullions down the middle of each lancet.
mullions = []
for i in range(12):
    (x0, y0), (x1, y1) = pt(124, i * 30), pt(188, i * 30)
    mullions.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}"/>')
o(f'<g stroke="#070a08" stroke-width="4">{"".join(mullions)}</g>')

# Tracery: the iron rings that hold the glass.
for r, w in [(52, 7), (116, 8), (204, 10)]:
    o(f'<circle cx="256" cy="256" r="{r}" fill="none" stroke="#0a0d0b" stroke-width="{w}"/>')

# Iron bezel with the minute marks cut into it.
o('<circle cx="256" cy="256" r="228" fill="none" stroke="url(#iron)" stroke-width="40"/>')
o('<circle cx="256" cy="256" r="228" fill="none" stroke="#fff" stroke-width="40" filter="url(#hammered)" opacity=".35"/>')
o('<circle cx="256" cy="256" r="245.5" fill="none" stroke="#c4ccc5" stroke-width="1.5" opacity=".45"/>')  # bevel highlight
o('<circle cx="256" cy="256" r="211" fill="none" stroke="#3dff8a" stroke-width="1.5" opacity=".35"/>')   # green rim light
o('<circle cx="256" cy="256" r="248" fill="none" stroke="#0a0d0b" stroke-width="3"/>')
o('<circle cx="256" cy="256" r="244" fill="none" stroke="url(#gold)" stroke-width="1.6" opacity=".85"/>')
o('<circle cx="256" cy="256" r="208.5" fill="none" stroke="#0a0d0b" stroke-width="3"/>')
ticks = []
for m in range(60):
    if m == 0:
        continue
    major = m % 5 == 0
    r0, r1 = (214, 242) if major else (226, 240)
    (x0, y0), (x1, y1) = pt(r0, m * 6), pt(r1, m * 6)
    ticks.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}" stroke-width="{4 if major else 2}"/>')
    if major:  # a chevron cut into the iron beside each hour mark
        (ax, ay), (bx, by), (cx_, cy_) = pt(236, m * 6 - 2.6), pt(229, m * 6), pt(236, m * 6 + 2.6)
        ticks.append(f'<polyline points="{ax},{ay} {bx},{by} {cx_},{cy_}" fill="none" stroke-width="2.2"/>')
o(f'<g stroke="#0b0e0c" stroke-linecap="round">{"".join(t for t in ticks if "polyline" not in t and "stroke-width=\"4\"" not in t)}</g>')
o(f'<g stroke="url(#gold)" stroke-linecap="round">{"".join(t for t in ticks if "polyline" in t or "stroke-width=\"4\"" in t)}</g>')

# Twelve o'clock: Midnight, the one mark that glows.
top = pt(242, 0)
o(f'<path d="M{top[0] - 9} {top[1] - 2}L{top[0] + 9} {top[1] - 2}L{top[0]} {top[1] + 22}Z" fill="#59ff9a" filter="url(#soft)" opacity=".9"/>')
o(f'<path d="M{top[0] - 7} {top[1]}L{top[0] + 7} {top[1]}L{top[0]} {top[1] + 18}Z" fill="#d6ffe4"/>')

# Rivets on the bezel, between the hours.
for i in range(12):
    x, y = pt(228, i * 30 + 15)
    o(f'<circle cx="{x}" cy="{y}" r="4.2" fill="url(#boss)" stroke="#0a0d0b" stroke-width="1.2"/>')

# The minute hand at 12: a blade from a counterweight below the boss to just under the Midnight mark.
tip, base_l, base_r = pt(200, 0), (C - 15, C + 6), (C + 15, C + 6)
shoulder_l, shoulder_r = (C - 21, C - 150), (C + 21, C - 150)
tail_l, tail_r, tail = (C - 12, C + 30), (C + 12, C + 30), (C, C + 62)
o(f'<path d="M{tip[0]} {tip[1]}L{shoulder_r[0]} {shoulder_r[1]}L{base_r[0]} {base_r[1]}L{tail_r[0]} {tail_r[1]}L{tail[0]} {tail[1]}'
  f'L{tail_l[0]} {tail_l[1]}L{base_l[0]} {base_l[1]}L{shoulder_l[0]} {shoulder_l[1]}Z" fill="url(#blade)" stroke="#070a08" stroke-width="3" stroke-linejoin="round"/>')
o(f'<line x1="{C}" y1="{C - 32}" x2="{C}" y2="{C - 186}" stroke="#7dffb0" stroke-width="2.5" opacity=".85"/>')

# The boss at the centre, riveted.
o('<circle cx="256" cy="256" r="30" fill="url(#boss)" stroke="#070a08" stroke-width="3"/>')
for i in range(6):
    x, y = pt(19, i * 60)
    o(f'<circle cx="{x}" cy="{y}" r="2.6" fill="#0d100e"/>')
o('<circle cx="256" cy="256" r="7" fill="#59ff9a"/>')

o("</svg>")
print("\n".join(out))
