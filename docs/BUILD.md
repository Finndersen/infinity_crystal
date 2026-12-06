<p align="center"><img src="images/crystal-logo.svg" width="120" alt=""></p>

<h1 align="center">Build Your Own Infinity Crystal</h1>

<p align="center">Materials · fabrication files · LED layout · wiring · assembly</p>

---

**Contents**

1. [How it works](#1-how-it-works)
2. [Bill of materials](#2-bill-of-materials)
3. [Fabricate the parts](#3-fabricate-the-parts)
4. [Prepare the LED strips](#4-prepare-the-led-strips)
5. [Wiring](#5-wiring)
6. [Assembly](#6-assembly)
7. [Controller setup](#7-controller-setup)
8. [Tips & lessons learned](#8-tips--lessons-learned)

---

## 1. How it works

The crystal is a six-sided, diamond-faceted shell made of two halves:

| Section | Panels | Shape |
|---|---|---|
| **Lower body** | 6 × panel **B** | Long tapering panels from the base up to a zig-zag "girdle" |
| **Crown** | 3 × panel **A** | Wider kite-shaped panels meeting at the apex |
| **Cap** | 1 × panel **C** | Small hexagon closing the bottom of the crystal |

The girdle zig-zags between three **low** points and three **high** points. That's what gives the
LEDs their layout: six strips start together in the base, three **short** strips stop at the low
girdle points, and three **long** strips continue past the high points and along the crown ridges
all the way to the apex.

```
                    ▲ apex
                   ╱│╲            ── long strips follow the 3 crown ridges
                  ╱ │ ╲
       high ◆────╱  │  ╲────◆ high   (≈75 cm up the long strips)
            │╲         ╱ │
       low  ◆ ╲       ╱  ◆ low      (≈60 cm — short strips end here)
            │  │     │   │
            │  │     │   │          ── all 6 strips run up the lower seams
             ╲ │     │  ╱
              ╲│_____│_╱
              [  base  ]            ── controller + mic hidden inside
```

All panels are mirrored, so every LED is reflected back and forth between the facets — that's the
"infinity" effect.

## 2. Bill of materials

### Structure

| Qty | Item | Notes |
|---|---|---|
| 10 | Laser-cut **3 mm acrylic panels with mirror film** | 3 × A, 6 × B (3 normal + 3 mirrored, see below), 1 × C. Largest panel is 665 × 159 mm. Cut list in [`cutlist.txt`](../cad/exports/crystal_panels_dxf/cutlist.txt). |
| 1 | **3D-printed base** | [`base.stl`](../cad/exports/base.stl). Single piece, needs a large-format printer (≈ 330 mm footprint). PETG or PLA. |
| — | **Tape** | For hinging the panels together along their inside edges during assembly. |
| — | **Viscous UV-curing resin** + UV torch | Glues the seams. A thick/viscous resin stays in the seam instead of running down the panel. |

<!-- TODO(finn): note the specific acrylic/film product or supplier, the tape you used, and the UV resin brand if worth recommending. -->

### Electronics

| Qty | Item | Notes |
|---|---|---|
| 1 | **5 m reel of 2.7 mm COB addressable LED strip, 160 LED/m** | Exactly enough: 3 × 60 cm + 3 × 106 cm = 4.98 m (798 LEDs). Colour order GRB. |
| 1 | **[Pixelblaze V3](https://electromage.com/pixelblaze)** controller | Or WLED on an ESP32, or any addressable-LED controller. |
| 1 | **Pixelblaze Sensor Expansion Board** *(optional)* | Microphone + 32-band FFT. Needed for the sound-reactive patterns and the Auto-Vibe DJ. |
| 1 | **Logic level shifter / buffer** *(optional)* | Used to drive six strips in parallel from one data pin with a clean signal — see [Wiring](#5-wiring). |
| 1 | **Power supply** matched to your strip voltage | |
| — | Hook-up wire, solder, heat-shrink | |

<!-- TODO(finn): fill in the level-shifter chip used, PSU voltage/current, and connector type. -->

## 3. Fabricate the parts

There are two ways to get fabrication files:

- **Use the files as built** — everything in [`cad/exports/`](../cad/exports/) matches the
  crystal in the photos (900 mm tall, 380 mm wide at the girdle, 190 mm at the base).
- **Customise the design** — open [`cad/index.html`](../cad/index.html) in a browser, adjust the
  sliders, then export new DXFs and STL from the **Export** tab. See [cad/README.md](../cad/README.md).

### Panels (laser cut)

| File | Cut | Part |
|---|---|---|
| `panel_PA_x3.dxf` | 3 | Crown panels |
| `panel_PB_x3.dxf` | 3 | Lower body panels |
| `panel_PB_mirrored_x3.dxf` | 3 | Lower body panels, **mirror image** |
| `panel_PC_x1.dxf` | 1 | Bottom cap |

> [!IMPORTANT]
> **Half of the lower panels must be cut mirrored.** The six lower panels are all the same shape,
> but they're asymmetric — when laid out side by side to be joined, every other panel is flipped
> over. Because the mirror film is only on one side, a flipped panel would end up with its film on
> the wrong side. Cutting three panels from the mirrored DXF means all six have their film facing
> the same way once they're laid out.

Tell your cutting service which side of the sheet carries the film so the mirrored parts come out
correctly. The DXFs are cut to the exact panel outlines (butt joints at the inside edges, no kerf
compensation).

### Base (3D printed)

Print `base.stl` as one piece. The pedestal has a socket that grips the bottom of the crystal, a
recessed ledge the panels sit on, a central wiring hole and an internal cavity for the
controller. The skirt has a steep inner overhang, so print it **upside down** or with supports.

## 4. Prepare the LED strips

Cut the 5 m reel into six lengths:

| Qty | Length | ≈ LEDs | Runs along |
|---|---|---|---|
| 3 | 60 cm | 96 | A lower seam from the base up to a **low** girdle point |
| 3 | 106 cm | 170 | A lower seam up to a **high** girdle point, then along a crown ridge to the apex |

All six strips start at the base end (pixel 0 at the bottom) so they light up in sync when wired in
parallel. Leave enough lead wire at the bottom of each to reach the controller through the base's
wiring hole.

<!-- TODO(finn): note whether the strips run on the inside face of the seam or in the corner itself. -->

## 5. Wiring

The six strips are wired **in parallel**: every strip shares the same data line, so all six show
identical pixels and the controller only has to drive 170 pixels. Each strip gets its own power
and ground feed from the supply.

```
                         ┌──────────────► strip 1 (106 cm)
                         ├──────────────► strip 2 (106 cm)
 Pixelblaze ── data ──► [level shifter] ─┼──────────────► strip 3 (106 cm)
                         ├──────────────► strip 4 (60 cm)
                         ├──────────────► strip 5 (60 cm)
                         └──────────────► strip 6 (60 cm)
 PSU +V / GND ─────────────────────────────► all strips + Pixelblaze
```

A **level shifter / buffer** sits between the controller and the strips. Splitting one data line
six ways adds load and long leads, and a buffer gives each strip a strong, clean 5 V signal.
It may well work without one (try it first if you want to keep things simple) — but if you see
flicker or glitching on some strips, the buffer is the fix.

<!-- TODO(finn): photo of the wiring inside the base. -->

## 6. Assembly

### Step 1 — Lower body

1. Lay the six lower panels side by side, **film all facing the same way**, alternating normal and
   mirrored panels so their long edges meet.
2. **Tape the panels together along the inside edges** — the five seams between neighbouring panels.
   The tape acts as a hinge.
3. Attach the LED strips to the inside of the lower seams: the three **short** strips on the seams
   that end at the low girdle points and the lower part of the three **long** strips on the seams
   that end at the high points.
4. Fold the taped strip of panels into a hexagonal tube and **stand it up in the base**. The base
   socket holds everything in the correct shape.
5. Glue the **final, sixth seam** along the outside with viscous UV resin and cure it with the UV torch.

### Step 2 — Crown

1. Lay the three crown panels out the same way and tape their inside edges together.
2. Adhere the top section of each **long** strip to the inside of one of the crown seams, running
   up to the apex.
3. Fold into the pyramid shape and glue the final seam with UV resin.

### Step 3 — Join the halves

1. Feed the long strips through and **sit the crown on top of the lower body** — the zig-zag girdle
   edges mate up.
2. Run UV resin along **all of the girdle edges** and cure to seal the crown in place.
3. Route all the strip leads down through the wiring hole and connect them to the controller in the base.

<!-- TODO(finn): where/when the bottom cap panel (C) goes in, and any build photos for each step. -->

## 7. Controller setup

### Pixelblaze (recommended)

In the Pixelblaze **Settings** page:

| Setting | Value |
|---|---|
| LED type | WS2812 / SK6812 / NeoPixel |
| Pixel count | **170** (the length of one long strip) |
| Colour order | **GRB** |
| Mapping | Default 1D (no pixel map needed) |

Then load the custom patterns and the phone remote from [`pixelblaze/`](../pixelblaze/) — see
[pixelblaze/README.md](../pixelblaze/README.md).

### WLED or other controllers

Any addressable-LED controller works: configure a single 170-pixel GRB segment on one data pin.
The custom patterns are Pixelblaze-specific, but the geometry notes in
[pixelblaze/README.md](../pixelblaze/README.md#crystal-geometry) (where the girdle and crown start)
will help you set up WLED segments or effects.

## 8. Tips & lessons learned

- **Dark space looks best.** The mirrors multiply every light, so crisp moving points separated by
  darkness look far deeper than a flat wash of colour.
- **Keep brightness low.** Mirrors amplify everything — the as-built crystal runs at about 6.5 %
  global brightness.
- **The mic works inside the base.** The Sensor Board sits in the enclosed pedestal; the
  sound-reactive patterns self-normalise so they still respond to music at any volume.
- **Dry-fit before resin.** Tape is forgiving; cured resin isn't. Stand the taped body in the base
  and check every seam lines up before gluing.
