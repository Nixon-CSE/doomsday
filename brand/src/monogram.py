"""
Doomsday's monogram: a "D" in a forged ring. The D's counter is a stained-glass clock face, and its
hand rises from the hub through the top of the D and the ring, pointing straight up: Midnight. Original
geometry: the guide image for the photoreal logo, so the shapes come out exactly as drawn.

    python3 brand/src/monogram.py > brand/src/monogram.svg
"""

from math import cos, radians, sin

C = 256


def pt(r: float, deg: float, cx: float = C, cy: float = C) -> tuple[float, float]:
    a = radians(deg - 90)
    return (round(cx + r * cos(a), 2), round(cy + r * sin(a), 2))


D_OUTER = "M162 140H264C324 140 356 190 356 256C356 322 324 372 264 372H162Z"
D_COUNTER = "M206 184H260C295 184 312 216 312 256C312 296 295 328 260 328H206Z"
# The hand: a blade from just below the hub to a point above the ring, at 12 o'clock.
BLADE = "M256 284L246 256L245 70L256 16L267 70L266 256Z"
GLASS_CENTRE = (256, 256)

out = []
o = out.append
o('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">')
o("""<defs>
  <radialGradient id="bg" cx="50%" cy="48%" r="60%"><stop offset="0" stop-color="#0f2a1b"/><stop offset=".6" stop-color="#050b08"/><stop offset="1" stop-color="#010201"/></radialGradient>
  <linearGradient id="steel" x1="0" y1="0" x2="1" y2="1">
    <stop offset="0" stop-color="#e9eeea"/><stop offset=".3" stop-color="#8f9a92"/><stop offset=".5" stop-color="#2c332e"/><stop offset=".7" stop-color="#a7b1a9"/><stop offset="1" stop-color="#3a423c"/>
  </linearGradient>
  <linearGradient id="gold" gradientUnits="userSpaceOnUse" x1="0" y1="0" x2="512" y2="512">
    <stop offset="0" stop-color="#f6e09a"/><stop offset=".4" stop-color="#c99a3a"/><stop offset=".6" stop-color="#7a5618"/><stop offset="1" stop-color="#e3bd68"/>
  </linearGradient>
  <radialGradient id="glass" gradientUnits="userSpaceOnUse" cx="256" cy="256" r="80">
    <stop offset="0" stop-color="#d8ffe6"/><stop offset=".35" stop-color="#4dea8f"/><stop offset=".8" stop-color="#14894a"/><stop offset="1" stop-color="#0a4a2a"/>
  </radialGradient>
  <radialGradient id="glow"><stop offset=".4" stop-color="#2ccf72" stop-opacity=".5"/><stop offset="1" stop-color="#2ccf72" stop-opacity="0"/></radialGradient>
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="6"/></filter>
  <clipPath id="counter"><path d="{counter}"/></clipPath>
</defs>""".replace("{counter}", D_COUNTER))
o('<rect width="512" height="512" fill="url(#bg)"/>')
o('<circle cx="256" cy="256" r="230" fill="url(#glow)"/>')

# The forged ring, with hour marks cut into it; gold edges.
o('<circle cx="256" cy="262" r="206" fill="none" stroke="#050806" stroke-width="44"/>')
o('<circle cx="256" cy="262" r="206" fill="none" stroke="url(#steel)" stroke-width="36"/>')
o('<circle cx="256" cy="262" r="224" fill="none" stroke="url(#gold)" stroke-width="3"/>')
o('<circle cx="256" cy="262" r="188" fill="none" stroke="url(#gold)" stroke-width="3"/>')
ticks = []
for h in range(12):
    (x0, y0), (x1, y1) = pt(196, h * 30, 256, 262), pt(216, h * 30, 256, 262)
    ticks.append(f'<line x1="{x0}" y1="{y0}" x2="{x1}" y2="{y1}"/>')
o(f'<g stroke="#0a0d0b" stroke-width="5" stroke-linecap="round">{"".join(ticks)}</g>')

# The D: steel with a gold edge; its counter is stained glass, leaded from the centre like a rose window.
o(f'<path d="{D_OUTER}" fill="#050806" transform="translate(4 6)" opacity=".7"/>')
o(f'<path d="{D_OUTER}" fill="url(#steel)" stroke="#050806" stroke-width="5" stroke-linejoin="round"/>')
o(f'<path d="{D_OUTER}" fill="none" stroke="url(#gold)" stroke-width="2.5" transform="translate(0 0)" stroke-linejoin="round"/>')
o(f'<path d="{D_COUNTER}" fill="url(#glass)"/>')
lead = []
gx, gy = GLASS_CENTRE
for i in range(12):
    x, y = pt(140, i * 30, gx, gy)
    lead.append(f'<line x1="{gx}" y1="{gy}" x2="{x}" y2="{y}"/>')
lead.append(f'<circle cx="{gx}" cy="{gy}" r="26" fill="none"/>')
lead.append(f'<circle cx="{gx}" cy="{gy}" r="52" fill="none"/>')
o(f'<g clip-path="url(#counter)" stroke="#050806" stroke-width="4">{"".join(lead)}</g>')
o(f'<path d="{D_COUNTER}" fill="none" stroke="#050806" stroke-width="6" stroke-linejoin="round"/>')
o(f'<path d="{D_COUNTER}" fill="none" stroke="url(#gold)" stroke-width="2" stroke-linejoin="round"/>')

# The hand rising through the D and the ring, pointing straight up. Midnight.
o(f'<path d="{BLADE}" fill="url(#steel)" stroke="#050806" stroke-width="5" stroke-linejoin="round"/>')
o('<line x1="256" y1="40" x2="256" y2="236" stroke="#7dffb0" stroke-width="2.5" opacity=".9"/>')
o('<circle cx="256" cy="16" r="14" fill="#59ff9a" filter="url(#soft)" opacity=".9"/>')
o(f'<circle cx="{gx}" cy="{gy}" r="16" fill="url(#steel)" stroke="#050806" stroke-width="4"/><circle cx="{gx}" cy="{gy}" r="5" fill="#9dffc2"/>')

o("</svg>")
print("\n".join(out))
