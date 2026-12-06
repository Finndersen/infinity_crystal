"""Generate SVG art (banner.svg, crystal-logo.svg, led-layout.svg, wiring.svg) of the Infinity Crystal.

Geometry is the as-built design (cad/designs/as_built.json), computed with the same
diamond-mode formulas as buildCrystal() in cad/model.js: 6 body panels (bottom hex ->
zig-zag girdle), 3 crown kites (girdle -> apex). Short LED strips run up the 3 seams
ending at the low girdle points; long strips run up the 3 seams ending at the high
points and continue along the crown ridges to the apex.

Usage: python3 generate_art.py [out_dir]
"""
import math
import sys

AS_BUILT = {"H": 900, "ratio": 2.6, "midW": 380, "botW": 190, "zz": 8}
STRIP_LONG_CM, STRIP_SHORT_CM = 106, 60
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


def diamond_geometry(H: float, ratio: float, midW: float, botW: float, zz: float):
    """Mirror of buildCrystal()'s 6-sided diamond mode. Returns (bottom, girdle, apex, zg);
    even indices are the high-point (long-strip) seams, odd the low-point (short-strip) seams."""
    m = 3
    zg = ratio / (ratio + 1) * H
    R, ra = midW / 2, botW / 2
    rL = R * min(0.97, max(0.55, 0.5 + (zz / 14) * 0.45))
    zL = H + (zg - H) * rL / (R * math.cos(math.pi / m))
    a0 = vertex(R, 0, zg)
    b0 = vertex(rL, math.pi / m, zL)
    sub = lambda a, b: tuple(x - y for x, y in zip(a, b))
    nrm = (lambda a, b: (a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]))(sub(b0, a0), sub((ra, 0, 0), a0))
    dir_b = (math.cos(math.pi / m), math.sin(math.pi / m), 0)
    rb = sum(n * a for n, a in zip(nrm, a0)) / sum(n * d for n, d in zip(nrm, dir_b))
    bottom, girdle = [], []
    for k in range(m):
        aa, ab = 2 * math.pi * k / m, 2 * math.pi * k / m + math.pi / m
        bottom += [vertex(ra, aa, 0), vertex(rb, ab, 0)]
        girdle += [vertex(R, aa, zg), vertex(rL, ab, zL)]
    return bottom, girdle, (0.0, 0.0, H), zg


bottom, girdle, apex, Z_GIRDLE = diamond_geometry(**AS_BUILT)
Z_LOW = girdle[1][2]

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


def diagram() -> str:
    """Dimensioned LED-layout drawing for the build guide: true front elevation + top-view inset."""
    w, h = 1000, 780
    k = 0.6
    ox, oy = 330, 650
    az = math.radians(-12)

    def view(p):
        x, y, z = p
        return x * math.cos(az) - y * math.sin(az), x * math.sin(az) + y * math.cos(az), z

    def xy(p):
        sx, _, z = view(p)
        return ox + sx * k, oy - z * k

    def front(*ps) -> bool:
        return sum(view(p)[1] for p in ps) / len(ps) <= 1e-6

    def seg(a, b, cls):
        (x1, y1), (x2, y2) = xy(a), xy(b)
        return f'<line class="{cls}" x1="{x1:.1f}" y1="{y1:.1f}" x2="{x2:.1f}" y2="{y2:.1f}"/>'

    out = []
    for a, b in bottom_edges:
        out.append(seg(a, b, "frame" if front(a, b) else "frame back"))
    for a, b in girdle_edges:
        out.append(seg(a, b, "girdle" if front(a, b) else "girdle back"))
    for a, b in crown_ridges:
        out.append(seg(a, b, "long" if front(a, b) else "long back"))
    for a, b, is_long in seams:
        cls = "long" if is_long else "short"
        out.append(seg(a, b, cls if front(a, b) else cls + " back"))
    for i, g in enumerate(girdle):
        x, y = xy(g)
        op = "1" if front(g) else "0.4"
        out.append(f'<circle class="{"dot-high" if i % 2 == 0 else "dot-low"}" cx="{x:.1f}" cy="{y:.1f}" r="5.5" opacity="{op}"/>')
    ax, ay = xy(apex)
    out.append(f'<circle class="dot-apex" cx="{ax:.1f}" cy="{ay:.1f}" r="6"/>')
    out.append(f'<polygon class="base" points="{ox - 70},{oy} {ox + 70},{oy} {ox + 100},{oy + 45} {ox - 100},{oy + 45}"/>')
    out.append(f'<text class="base-label" x="{ox}" y="{oy + 29}" text-anchor="middle">base</text>')

    # Height dimensions, stacked left of the crystal
    left_x = min(xy(p)[0] for p in bottom + girdle)
    dims = [(Z_LOW, "521", "low points"), (Z_GIRDLE, "650", "high points"), (apex[2], "900", "apex")]
    for col, (z, val, what) in enumerate(dims):
        dx = left_x - 40 - col * 62
        y_top = oy - z * k
        ref_x = min(xy(p)[0] for p in girdle if abs(p[2] - z) < 1e-6) if z != apex[2] else ax
        out.append(f'<line class="ext" x1="{ref_x - 6:.1f}" y1="{y_top:.1f}" x2="{dx - 8:.1f}" y2="{y_top:.1f}"/>')
        out.append(f'<line class="ext" x1="{left_x - 6:.1f}" y1="{oy}" x2="{dx - 8:.1f}" y2="{oy}"/>')
        out.append(f'<line class="dim" x1="{dx:.1f}" y1="{oy - 2}" x2="{dx:.1f}" y2="{y_top + 2:.1f}" marker-start="url(#arr)" marker-end="url(#arr)"/>')
        ty = (oy + y_top) / 2
        out.append(f'<text class="dim-t" transform="translate({dx - 9:.1f} {ty:.1f}) rotate(-90)" text-anchor="middle">{val} mm</text>')
        out.append(f'<text class="dim-s" transform="translate({dx + 17:.1f} {ty:.1f}) rotate(-90)" text-anchor="middle">to {what}</text>')

    # Callouts on the right
    def rightmost(cands):
        return max(cands, key=lambda p: xy(p)[0])

    lerp = lambda a, b, t: tuple(a[j] + (b[j] - a[j]) * t for j in range(3))
    front_girdle = [((girdle[i][j] + girdle[(i + 1) % 6][j]) / 2 for j in range(3)) for i in range(6) if front(girdle[i], girdle[(i + 1) % 6])]
    g_mid = rightmost([tuple(p) for p in front_girdle])
    long_seam = rightmost([lerp(a, b, 0.45) for a, b, is_long in seams if is_long and front(a, b)])
    short_seam = rightmost([lerp(a, b, 0.45) for a, b, is_long in seams if not is_long and front(a, b)])
    lx = 600
    labels = [
        (apex, 120, "Apex", ["the 3 long strips meet here"]),
        (g_mid, 250, "Girdle", ["where the crown meets the body —", "zig-zags between 3 high and 3 low points"]),
        (long_seam, 380, f"Long strip × 3 · {STRIP_LONG_CM} cm", ["up a seam to a high point,", "then along a crown ridge to the apex"]),
        (short_seam, 490, f"Short strip × 3 · {STRIP_SHORT_CM} cm", ["up a seam, ending at a low point"]),
    ]
    for p, ty, title, subs in labels:
        px, py = xy(p)
        out.append(f'<polyline class="leader" points="{px:.1f},{py:.1f} {lx - 22},{ty - 6} {lx - 8},{ty - 6}"/>')
        out.append(f'<circle class="leader-dot" cx="{px:.1f}" cy="{py:.1f}" r="2.5"/>')
        out.append(f'<text class="lbl" x="{lx}" y="{ty}">{title}</text>')
        for n, sub in enumerate(subs):
            out.append(f'<text class="sub" x="{lx}" y="{ty + 20 + n * 18}">{sub}</text>')
    out.append(f'<text class="note" x="{lx}" y="{560}">Strips start ~8 cm below the crystal, inside the base.</text>')

    # Top-view inset: diameters are circles through the corners (the hexagons are irregular)
    tx, ty, tk = 880, 665, 0.3
    tv = lambda p: (tx + p[0] * tk, ty - p[1] * tk)
    poly = lambda pts: " ".join(f"{tv(p)[0]:.1f},{tv(p)[1]:.1f}" for p in pts)
    R, ra = AS_BUILT["midW"] / 2, AS_BUILT["botW"] / 2
    out.append(f'<text class="lbl" x="{tx - 245}" y="{ty - 70}">Top view</text>')
    out.append(f'<circle class="ref" cx="{tx}" cy="{ty}" r="{R * tk:.1f}"/>')
    out.append(f'<circle class="ref" cx="{tx}" cy="{ty}" r="{ra * tk:.1f}"/>')
    out.append(f'<polygon class="plan-girdle" points="{poly(girdle)}"/>')
    out.append(f'<polygon class="plan-bottom" points="{poly(bottom)}"/>')
    for i, g in enumerate(girdle):
        x, y = tv(g)
        out.append(f'<circle class="{"dot-high" if i % 2 == 0 else "dot-low"}" cx="{x:.1f}" cy="{y:.1f}" r="3.5"/>')
    out.append(f'<text class="sub" x="{tx - 245}" y="{ty - 44}">Ø{AS_BUILT["midW"]} mm through</text>')
    out.append(f'<text class="sub" x="{tx - 245}" y="{ty - 26}">the 3 high points</text>')
    out.append(f'<text class="sub" x="{tx - 245}" y="{ty + 4}">Ø{AS_BUILT["botW"]} mm through</text>')
    out.append(f'<text class="sub" x="{tx - 245}" y="{ty + 22}">the bottom corners</text>')

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Dimensioned LED strip layout of the Infinity Crystal">
  <defs>
    <marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
      <path d="M0,1 L10,5 L0,9 z" fill="#c9c3ea"/>
    </marker>
  </defs>
  <style>
    .frame {{ stroke: #9aa3c7; stroke-width: 1.5; }}
    .girdle {{ stroke: #ffd166; stroke-width: 3; }}
    .long {{ stroke: #ff4fd8; stroke-width: 4; stroke-linecap: round; }}
    .short {{ stroke: #3ee6ff; stroke-width: 4; stroke-linecap: round; }}
    .back {{ stroke-opacity: 0.35; stroke-width: 2; stroke-dasharray: 6 5; }}
    .dot-high {{ fill: #ff4fd8; stroke: #fff; stroke-width: 1.5; }}
    .dot-low {{ fill: #3ee6ff; stroke: #fff; stroke-width: 1.5; }}
    .dot-apex {{ fill: #fff; }}
    .base {{ fill: #23232f; stroke: #4a4a63; stroke-width: 1.5; }}
    .base-label {{ font: 500 13px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #a9a9c4; }}
    .ext {{ stroke: #6f6890; stroke-width: 0.8; stroke-dasharray: 3 3; }}
    .dim {{ stroke: #c9c3ea; stroke-width: 1.2; }}
    .dim-t {{ font: 600 14px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #f1ecff; }}
    .dim-s {{ font: 400 12px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #a99fd0; }}
    .leader {{ fill: none; stroke: #8f86b8; stroke-width: 1; }}
    .leader-dot {{ fill: #c9c3ea; }}
    .lbl {{ font: 600 17px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #f1ecff; }}
    .sub {{ font: 400 14px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #a99fd0; }}
    .note {{ font: italic 400 13px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #8f86b8; }}
    .ref {{ fill: none; stroke: #6f6890; stroke-width: 1; stroke-dasharray: 4 3; }}
    .plan-girdle {{ fill: rgba(255,209,102,0.06); stroke: #ffd166; stroke-width: 1.8; }}
    .plan-bottom {{ fill: none; stroke: #9aa3c7; stroke-width: 1.4; }}
  </style>
  <rect width="{w}" height="{h}" rx="18" fill="#0d0b1a"/>
  {"".join(out)}
</svg>
"""


def wiring() -> str:
    """Wiring diagram for the build guide: one data line fanned out to six plugged strips."""
    w, h = 900, 500
    rows = [70 + i * 62 for i in range(6)]
    strips = [("1", 106), ("2", 106), ("3", 106), ("4", 60), ("5", 60), ("6", 60)]
    bus_x, rail_x, plug_x, strip_x, strip_max = 470, 500, 560, 640, 220
    out = []

    def box(x, y, bw, bh, title, sub, cls="box"):
        out.append(f'<rect class="{cls}" x="{x}" y="{y}" width="{bw}" height="{bh}" rx="10"/>')
        out.append(f'<text class="box-t" x="{x + bw / 2}" y="{y + bh / 2 - 2}" text-anchor="middle">{title}</text>')
        out.append(f'<text class="box-s" x="{x + bw / 2}" y="{y + bh / 2 + 17}" text-anchor="middle">{sub}</text>')

    mid = (rows[0] + rows[-1]) / 2
    box(30, mid - 40, 170, 80, "Pixelblaze V3", "+ Sensor Board")
    box(260, mid - 32, 150, 64, "Level shifter", "optional buffer", "box opt")
    box(30, 420, 170, 56, "5 V power supply", "via DC jack + switch")

    out.append(f'<line class="data" x1="200" y1="{mid}" x2="260" y2="{mid}"/>')
    out.append(f'<line class="data" x1="410" y1="{mid}" x2="{bus_x}" y2="{mid}"/>')
    out.append(f'<line class="data" x1="{bus_x}" y1="{rows[0]}" x2="{bus_x}" y2="{rows[-1]}"/>')
    out.append(f'<polyline class="power" points="200,448 {rail_x},448 {rail_x},{rows[0] + 10}"/>')
    out.append(f'<polyline class="power" points="115,420 115,{mid + 40}"/>')

    for y, (n, cm) in zip(rows, strips):
        out.append(f'<line class="data" x1="{bus_x}" y1="{y}" x2="{plug_x}" y2="{y}"/>')
        out.append(f'<line class="power" x1="{rail_x}" y1="{y + 10}" x2="{plug_x}" y2="{y + 10}"/>')
        out.append(f'<circle class="node-d" cx="{bus_x}" cy="{y}" r="3.5"/>')
        out.append(f'<circle class="node-p" cx="{rail_x}" cy="{y + 10}" r="3.5"/>')
        out.append(f'<rect class="plug-f" x="{plug_x}" y="{y - 10}" width="26" height="30" rx="4"/>')
        out.append(f'<rect class="plug-m" x="{plug_x + 28}" y="{y - 10}" width="26" height="30" rx="4"/>')
        out.append(f'<line class="lead" x1="{plug_x + 54}" y1="{y + 5}" x2="{strip_x}" y2="{y + 5}"/>')
        length = strip_max * cm / 106
        cls = "strip-long" if cm == 106 else "strip-short"
        out.append(f'<line class="{cls}" x1="{strip_x}" y1="{y + 5}" x2="{strip_x + length:.0f}" y2="{y + 5}"/>')
        out.append(f'<text class="strip-t" x="{strip_x}" y="{y - 12}">Strip {n} · {cm} cm</text>')

    out.append(f'<text class="cap" x="{plug_x + 27}" y="{rows[-1] + 44}" text-anchor="middle">JST SM 3-pin plugs</text>')
    ly = 448
    out.append(f'<line class="data" x1="640" y1="{ly - 6}" x2="680" y2="{ly - 6}"/><text class="leg" x="690" y="{ly - 1}">data (shared by all 6)</text>')
    out.append(f'<line class="power" x1="640" y1="{ly + 20}" x2="680" y2="{ly + 20}"/><text class="leg" x="690" y="{ly + 25}">+5 V and GND</text>')

    return f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" width="{w}" height="{h}" role="img" aria-label="Wiring: Pixelblaze data through a level shifter to six plugged LED strips, all powered from a 5 V supply">
  <style>
    .box {{ fill: #1b1830; stroke: #6d63a8; stroke-width: 1.5; }}
    .opt {{ stroke-dasharray: 6 4; }}
    .box-t {{ font: 600 16px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #f1ecff; }}
    .box-s {{ font: 400 13px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #a99fd0; }}
    .data {{ stroke: #9dff7a; stroke-width: 2.5; fill: none; }}
    .power {{ stroke: #ff6b6b; stroke-width: 2.5; fill: none; }}
    .node-d {{ fill: #9dff7a; }}
    .node-p {{ fill: #ff6b6b; }}
    .plug-f {{ fill: #e9e6f5; stroke: #8f86b8; }}
    .plug-m {{ fill: #cfcbe3; stroke: #8f86b8; }}
    .lead {{ stroke: #8f86b8; stroke-width: 3; }}
    .strip-long {{ stroke: #ff4fd8; stroke-width: 6; stroke-linecap: round; }}
    .strip-short {{ stroke: #3ee6ff; stroke-width: 6; stroke-linecap: round; }}
    .strip-t {{ font: 500 13px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #d8d2f2; }}
    .cap {{ font: 400 13px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #a99fd0; }}
    .leg {{ font: 400 14px 'Segoe UI', 'Helvetica Neue', Arial, sans-serif; fill: #d8d2f2; }}
  </style>
  <rect width="{w}" height="{h}" rx="18" fill="#0d0b1a"/>
  {"".join(out)}
</svg>
"""


if __name__ == "__main__":
    out_dir = sys.argv[1] if len(sys.argv) > 1 else "."
    with open(f"{out_dir}/crystal-logo.svg", "w") as fh:
        fh.write(logo())
    with open(f"{out_dir}/banner.svg", "w") as fh:
        fh.write(banner())
    with open(f"{out_dir}/led-layout.svg", "w") as fh:
        fh.write(diagram())
    with open(f"{out_dir}/wiring.svg", "w") as fh:
        fh.write(wiring())
