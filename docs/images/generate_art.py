"""Generate stylised SVG art (banner.svg, crystal-logo.svg) of the Infinity Crystal from its real topology.

6 lower panels (bottom hex -> zig-zag girdle), 3 crown kites (girdle -> apex).
Short LED strips run up the 3 low girdle seams, long strips run up the 3 high
seams and continue along the crown ridges to the apex.

Usage: python3 generate_art.py [out_dir]
"""
import math
import sys

BOT_R, GIRDLE_R = 95, 190
Z_LOW, Z_HIGH, Z_APEX = 575, 725, 900
AZIMUTH = math.radians(14)
ELEV = math.radians(14)


def vertex(r: float, ang: float, z: float) -> tuple[float, float, float]:
    return (r * math.cos(ang), r * math.sin(ang), z)


def project(p: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = p
    c, s = math.cos(AZIMUTH), math.sin(AZIMUTH)
    x, y = x * c - y * s, x * s + y * c
    sx = x
    sy = -(z * math.cos(ELEV) - y * math.sin(ELEV))
    depth = y * math.cos(ELEV) + z * math.sin(ELEV)
    return sx, sy, depth


angles = [math.radians(90 + 60 * i) for i in range(6)]
bottom = [vertex(BOT_R, a, 0) for a in angles]
girdle = [vertex(GIRDLE_R, a, Z_HIGH if i % 2 == 0 else Z_LOW) for i, a in enumerate(angles)]
apex = (0.0, 0.0, Z_APEX)

seams = [(bottom[i], girdle[i], i % 2 == 0) for i in range(6)]
crown_ridges = [(girdle[i], apex) for i in range(0, 6, 2)]
girdle_edges = [(girdle[i], girdle[(i + 1) % 6]) for i in range(6)]
bottom_edges = [(bottom[i], bottom[(i + 1) % 6]) for i in range(6)]
lower_faces = [[bottom[i], bottom[(i + 1) % 6], girdle[(i + 1) % 6], girdle[i]] for i in range(6)]
crown_faces = [[apex, girdle[i], girdle[(i + 1) % 6], girdle[(i + 2) % 6]] for i in range(0, 6, 2)]


def face_normal_y(face: list[tuple[float, float, float]]) -> float:
    pts = [project(p) for p in face]
    area = 0.0
    for (x1, y1, _), (x2, y2, _) in zip(pts, pts[1:] + pts[:1]):
        area += x1 * y2 - x2 * y1
    return area


def pts_attr(face, ox: float, oy: float, k: float) -> str:
    out = []
    for p in face:
        x, y, _ = project(p)
        out.append(f"{ox + x * k:.1f},{oy + y * k:.1f}")
    return " ".join(out)


def avg_depth(*ps) -> float:
    return sum(project(p)[2] for p in ps) / len(ps)


def line(a, b, ox, oy, k, cls) -> str:
    x1, y1, _ = project(a)
    x2, y2, _ = project(b)
    return (f'<line class="{cls}" x1="{ox + x1 * k:.1f}" y1="{oy + y1 * k:.1f}" '
            f'x2="{ox + x2 * k:.1f}" y2="{oy + y2 * k:.1f}"/>')


def crystal_group(ox: float, oy: float, k: float, uid: str, echoes: int = 4) -> str:
    parts = []
    front_faces = [f for f in lower_faces + crown_faces if face_normal_y(f) > 0]
    back_faces = [f for f in lower_faces + crown_faces if face_normal_y(f) <= 0]
    for f in back_faces:
        parts.append(f'<polygon class="back-face" points="{pts_attr(f, ox, oy, k)}"/>')

    # Infinity-mirror echoes: progressively smaller, dimmer copies of the LED seams
    cx, cy = ox, oy + project((0, 0, Z_LOW * 0.55))[1] * k
    for n in range(echoes, 0, -1):
        s = 1 - 0.17 * n
        op = 0.55 * (1 - n / (echoes + 1))
        tx, ty = cx * (1 - s), cy * (1 - s)
        seg = []
        for a, b, _ in seams:
            seg.append(line(a, b, ox, oy, k, "led-echo"))
        for a, b in crown_ridges:
            seg.append(line(a, b, ox, oy, k, "led-echo"))
        parts.append(f'<g opacity="{op:.2f}" transform="translate({tx:.1f} {ty:.1f}) scale({s:.3f})">{"".join(seg)}</g>')

    for a, b in bottom_edges + girdle_edges:
        cls = "edge-back" if avg_depth(a, b) > 0 else "edge"
        parts.append(line(a, b, ox, oy, k, cls))

    lit = []
    for a, b, _ in seams:
        back = avg_depth(a, b) > 0
        lit.append((avg_depth(a, b), line(a, b, ox, oy, k, "led-back" if back else "led")))
    for a, b in crown_ridges:
        back = avg_depth(a, b) > 0
        lit.append((avg_depth(a, b), line(a, b, ox, oy, k, "led-back" if back else "led")))
    lit.sort(key=lambda t: -t[0])
    parts.append(f'<g filter="url(#glow-{uid})">{"".join(l for _, l in lit)}</g>')

    for f in front_faces:
        parts.append(f'<polygon class="front-face" points="{pts_attr(f, ox, oy, k)}" fill="url(#facet-{uid})"/>')

    ax, ay, _ = project(apex)
    parts.append(f'<circle cx="{ox + ax * k:.1f}" cy="{oy + ay * k:.1f}" r="{6 * k * 4:.1f}" fill="url(#apex-{uid})"/>')
    return "\n".join(parts)


def base_group(ox: float, oy: float, k: float) -> str:
    top_w, bot_w, h = 120 * k * 2, 150 * k * 2, 75 * k * 1.6
    pts = [(-top_w / 2, 0), (top_w / 2, 0), (bot_w / 2, h), (-bot_w / 2, h)]
    poly = " ".join(f"{ox + x:.1f},{oy + y:.1f}" for x, y in pts)
    return f'<polygon class="base" points="{poly}"/><line class="base-rim" x1="{ox - top_w / 2:.1f}" y1="{oy:.1f}" x2="{ox + top_w / 2:.1f}" y2="{oy:.1f}"/>'


def defs(uid: str, y_bot: float, y_top: float) -> str:
    return f"""
  <defs>
    <linearGradient id="led-{uid}" x1="0" y1="{y_bot:.1f}" x2="0" y2="{y_top:.1f}" gradientUnits="userSpaceOnUse">
      <stop offset="0" stop-color="#ff4fd8"/>
      <stop offset="0.5" stop-color="#d9b8ff"/>
      <stop offset="1" stop-color="#5ef0ff"/>
    </linearGradient>
    <linearGradient id="facet-{uid}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#9ff3ff" stop-opacity="0.16"/>
      <stop offset="0.5" stop-color="#7a5cff" stop-opacity="0.05"/>
      <stop offset="1" stop-color="#ff5ec8" stop-opacity="0.12"/>
    </linearGradient>
    <radialGradient id="apex-{uid}">
      <stop offset="0" stop-color="#ffffff" stop-opacity="0.95"/>
      <stop offset="0.25" stop-color="#9ff3ff" stop-opacity="0.6"/>
      <stop offset="1" stop-color="#2be4ff" stop-opacity="0"/>
    </radialGradient>
    <filter id="glow-{uid}" x="-50%" y="-50%" width="200%" height="200%">
      <feGaussianBlur stdDeviation="3.2" result="b1"/>
      <feGaussianBlur stdDeviation="9" result="b2"/>
      <feMerge><feMergeNode in="b2"/><feMergeNode in="b1"/><feMergeNode in="SourceGraphic"/></feMerge>
    </filter>
  </defs>"""


def style(uid: str, stroke_k: float) -> str:
    return f"""
  <style>
    .back-face {{ fill: #0b0820; fill-opacity: 0.55; }}
    .front-face {{ stroke: #c9f6ff; stroke-opacity: 0.25; stroke-width: {0.8 * stroke_k:.2f}; }}
    .edge {{ stroke: #b8eaff; stroke-opacity: 0.55; stroke-width: {1.1 * stroke_k:.2f}; }}
    .edge-back {{ stroke: #b8eaff; stroke-opacity: 0.18; stroke-width: {0.9 * stroke_k:.2f}; }}
    .led {{ stroke: url(#led-{uid}); stroke-width: {2.6 * stroke_k:.2f}; stroke-linecap: round; }}
    .led-back {{ stroke: #a46bff; stroke-opacity: 0.55; stroke-width: {1.8 * stroke_k:.2f}; stroke-linecap: round; }}
    .led-echo {{ stroke: #ff4fd8; stroke-width: {2.2 * stroke_k:.2f}; stroke-linecap: round; }}
    .base {{ fill: #1a1a24; stroke: #3b3b52; stroke-width: {1.2 * stroke_k:.2f}; }}
    .base-rim {{ stroke: #ff6be0; stroke-opacity: 0.6; stroke-width: {1.5 * stroke_k:.2f}; }}
    .title {{ font: 700 54px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; letter-spacing: 6px; fill: #f4ecff; }}
    .subtitle {{ font: 400 19px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; letter-spacing: 3px; fill: #b9a8e6; }}
  </style>"""


def logo() -> str:
    uid = "logo"
    w = h = 256
    k = 0.23
    ox, oy = w / 2, 222
    y_top = oy + project(apex)[1] * k
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Infinity Crystal">
{defs(uid, oy, y_top)}{style(uid, 0.8)}
  <defs>
    <radialGradient id="badge-{uid}" cx="0.5" cy="0.45" r="0.7">
      <stop offset="0" stop-color="#2a1250"/>
      <stop offset="1" stop-color="#07050f"/>
    </radialGradient>
  </defs>
  <rect width="{w}" height="{h}" rx="56" fill="url(#badge-{uid})"/>
  {crystal_group(ox, oy, k, uid)}
  {base_group(ox, oy, k)}
</svg>
"""


def banner() -> str:
    uid = "banner"
    w, h = 1200, 420
    k = 0.37
    ox, oy = 215, 362
    y_top = oy + project(apex)[1] * k
    stars = []
    seed = 7
    for _ in range(70):
        seed = (seed * 1103515245 + 12345) % 2**31
        x = seed % w
        seed = (seed * 1103515245 + 12345) % 2**31
        y = seed % h
        seed = (seed * 1103515245 + 12345) % 2**31
        r = 0.4 + (seed % 10) / 10
        stars.append(f'<circle cx="{x}" cy="{y}" r="{r:.1f}" fill="#ffffff" opacity="{0.15 + (seed % 7) / 14:.2f}"/>')
    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Infinity Crystal — a mirrored LED crystal sculpture">
{defs(uid, oy, y_top)}{style(uid, 1.0)}
  <defs>
    <radialGradient id="bg-{uid}" cx="0.18" cy="0.55" r="0.9">
      <stop offset="0" stop-color="#2a1250"/>
      <stop offset="0.45" stop-color="#100a26"/>
      <stop offset="1" stop-color="#05040c"/>
    </radialGradient>
    <linearGradient id="title-{uid}" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="#ff7de0"/>
      <stop offset="0.5" stop-color="#c9a6ff"/>
      <stop offset="1" stop-color="#5ee9ff"/>
    </linearGradient>
  </defs>
  <rect width="{w}" height="{h}" rx="22" fill="url(#bg-{uid})"/>
  {"".join(stars)}
  {crystal_group(ox, oy, k, uid)}
  {base_group(ox, oy, k)}
  <text x="420" y="190" class="title" fill="url(#title-{uid})" style="fill:url(#title-{uid})">INFINITY CRYSTAL</text>
  <text x="424" y="236" class="subtitle">AN INFINITY-MIRROR LED SCULPTURE</text>
  <text x="424" y="270" class="subtitle" style="font-size:16px;fill:#8f80c0">parametric CAD · two-way mirror acrylic · 798 LEDs · Pixelblaze</text>
</svg>
"""


if __name__ == "__main__":
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "."
    with open(f"{out_dir}/crystal-logo.svg", "w") as fh:
        fh.write(logo())
    with open(f"{out_dir}/banner.svg", "w") as fh:
        fh.write(banner())
