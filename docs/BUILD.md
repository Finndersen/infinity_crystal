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

The crystal is a six-sided, diamond-faceted shell made of two halves that meet at the
**girdle** — the jeweller's name for the widest ring of a cut gem, where its top and bottom halves
join.

| Section | Panels | Shape |
|---|---|---|
| **Body** (bottom half) | 6 × panel **B** | Long tapering panels from the base up to the girdle |
| **Crown** (top half) | 3 × panel **A** | Wider kite-shaped panels meeting at the apex |
| **Cap** | 1 × panel **C** | Small hexagon closing the bottom of the crystal |

The girdle isn't a flat ring: going around the crystal it steps up and down between **three high
points and three low points**. Each crown panel spans from one high point, down through a low point,
to the next high point.

That zig-zag sets out the LEDs. All six strips start together at the base and run up the six
vertical seams of the body:

- the 3 **short strips** (60 cm) stop at the **low** points;
- the 3 **long strips** (106 cm) carry on past the **high** points and up the crown ridges to the apex.

<p align="center">
  <img src="images/led-layout.svg" alt="Dimensioned front view and top view of the crystal: 900 mm to the apex, 650 mm to the 3 high girdle points, 521 mm to the 3 low points; Ø380 mm through the high points, Ø190 mm at the bottom; short strips end at the low points, long strips continue up the crown ridges to the apex" width="95%">
</p>

Every panel is mirrored, so each LED is reflected back and forth between the facets — that's the
"infinity" effect.

## 2. Bill of materials

### Structure

| Qty | Item | Notes |
|---|---|---|
| 10 | Laser-cut **3 mm semi-reflective (two-way) mirror acrylic** panels | Or clear acrylic plus mirror film — see [Panels](#panels-laser-cut). 3 × A, 6 × B (3 normal + 3 mirrored, see below), 1 × C. Largest panel is 665 × 159 mm. Cut list in [`cutlist.txt`](../cad/exports/crystal_panels_dxf/cutlist.txt). |
| 1 | **3D-printed base** | [`base.stl`](../cad/exports/base.stl). Single piece, needs a large-format printer (≈ 330 mm footprint). PETG or PLA. |
| — | **Tape** | For hinging the panels together along their inside edges during assembly. |
| — | **Viscous UV-curing resin** + UV torch | Glues the seams. A thick/viscous resin stays in the seam instead of running down the panel. |
| — | **Isopropyl alcohol** + paper towels | Cleans uncured resin off the panel faces before curing. |

<!-- TODO(finn): note the specific acrylic/film product or supplier, the tape you used, and the UV resin brand if worth recommending. -->

### Electronics

| Qty | Item | Notes |
|---|---|---|
| 1 | **5 m reel of ultra-narrow 2.7 mm COB WS2812B LED strip, 160 LED/m, 5 V** | Individually addressable. Exactly enough: 3 × 60 cm + 3 × 106 cm = 4.98 m (798 LEDs). Colour order GRB. |
| 1 | **[Pixelblaze V3](https://electromage.com/pixelblaze)** controller | Or WLED on an ESP32, or any addressable-LED controller. |
| 1 | **Pixelblaze Sensor Expansion Board** *(optional)* | Microphone + 32-band FFT. Needed for the sound-reactive patterns and the Auto-Vibe DJ. |
| 1 | **Logic level shifter / buffer** *(optional)* | Used to drive six strips in parallel from one data pin with a clean signal — see [Wiring](#5-wiring). |
| 1 | **5 V power supply** | |
| 1 | **2.1 mm DC barrel jack**, panel mount | Power input, mounted in the base. |
| 1 | **Toggle switch**, panel mount | Power on/off, mounted in the base. |
| 6+ pairs | **3-pin JST SM connectors** (male + female, pre-wired pigtails) | The standard LED-strip plug. One pair per strip, so strips can be unplugged from the controller. |
| — | Hook-up wire, solder, heat-shrink | |

<!-- TODO(finn): fill in the level-shifter chip used, PSU voltage/current, and connector type. -->

## 3. Fabricate the parts

There are two ways to get fabrication files:

- **Use the files as built** — everything in [`cad/exports/`](../cad/exports/) matches the
  crystal in the photos (900 mm tall, 380 mm wide at the girdle, 190 mm at the base).
- **Customise the design** — open [`cad/index.html`](../cad/index.html) in a browser, adjust the
  sliders, then export new DXFs and STL from the **Export** tab. See [cad/README.md](../cad/README.md).

### Panels (laser cut)

The easiest route is a local or online **acrylic fabricator that cuts to your own design files**
(laser cutting from DXF is standard). Ideally have them cut **3 mm semi-reflective (two-way) mirror
acrylic**, so the panels arrive ready to assemble.

If you can't find a fabricator that stocks mirror acrylic, have the panels cut from **3 mm clear
acrylic** instead, buy **semi-reflective (two-way) mirror film**, and apply it to one side of each
panel yourself.

| File | Cut | Part |
|---|---|---|
| `panel_PA_x3.dxf` | 3 | Crown panels |
| `panel_PB_x3.dxf` | 3 | Lower body panels |
| `panel_PB_mirrored_x3.dxf` | 3 | Lower body panels, **mirror image** |
| `panel_PC_x1.dxf` | 1 | Bottom cap, with a Ø20 mm centre hole for the LED leads |

> [!IMPORTANT]
> **Half of the lower panels must be cut mirrored.** The six lower panels are all the same shape,
> but they're asymmetric — when laid out side by side to be joined, every other panel is flipped
> over. Because the mirror film is only on one side, a flipped panel would end up with its film on
> the wrong side. Cutting three panels from the mirrored DXF means all six have their film facing
> the same way once they're laid out. (If you're applying film yourself to clear panels, just put it
> on the matching side of each panel.)

If you're ordering mirror acrylic, tell your fabricator which side of the sheet carries the mirror
coating so the mirrored parts come out correctly. The DXFs are cut to the exact panel outlines (butt joints at the inside edges, no kerf
compensation).

### Base (3D printed)

Print `base.stl` as one piece. The pedestal has a socket that grips the bottom of the crystal, a
recessed ledge the panels sit on, a central wiring hole and an internal cavity for the
controller. The skirt has a steep inner overhang, so print it **upside down** or with supports.

The bottom cap (panel C) is cut 0.5 mm smaller all round than the crystal's inside, with a centre
hole for the LED leads. Both are parameters in the CAD tool (**Bottom cap** group) if you want a
different fit or hole size.

#### Fitting out the base

> [!NOTE]
> This part is the plan for the finished piece and hasn't been done on the original build yet.

Drill the printed base to take the electronics:

- a hole for the **2.1 mm DC barrel jack** (power in) and one for the **toggle switch**;
- a few small holes near where the microphone sits, so sound reaches the Sensor Board more easily.

There's plenty of room inside for the Pixelblaze — for example, fixed to the underside of the
ledge plate the crystal sits on, next to the central wiring hole.

## 4. Prepare the LED strips

Cut the 5 m reel into six lengths:

| Qty | Length | ≈ LEDs | Runs along |
|---|---|---|---|
| 3 | 60 cm | 96 | A lower seam from the base up to a **low** girdle point |
| 3 | 106 cm | 170 | A lower seam up to a **high** girdle point, then along a crown ridge to the apex |

All six strips start at the base end (pixel 0 at the bottom) so they light up in sync when wired in
parallel.

**Add a plug to each strip.** Solder one half of a 3-pin JST SM connector pigtail to the input end
of each strip (+5 V, data, GND), insulate the joints with heat-shrink, and make the leads long enough
to reach the controller through the base's wiring hole. The matching halves go on the controller
side (see [Wiring](#5-wiring)). You could solder the strips straight to the controller, but plugs
make it easy to disconnect the crystal from the electronics for testing, repairs or moving it.

**Where the strips go.** Each strip runs along an inside seam. That inside corner is a concave
angle, so a strip centred in the corner has nothing flat to stick to. Instead, stick it flat
against **one of the two panel faces, right along the seam**.

## 5. Wiring

The six strips are wired **in parallel**: every strip shares the same data line, so all six show
identical pixels and the controller only has to drive 170 pixels. Each strip gets its own power
and ground feed from the supply, and plugs into its own 3-pin JST SM socket on the controller side.

<p align="center">
  <img src="images/wiring.svg" alt="Wiring: the Pixelblaze data line goes through an optional level shifter and fans out to six LED strips, each connected with a 3-pin JST SM plug; a 5 V supply powers the strips and the Pixelblaze" width="90%">
</p>

A **level shifter / buffer** sits between the controller and the strips. Splitting one data line
six ways adds load and long leads, and a buffer gives each strip a strong, clean 5 V signal.
It may well work without one (try it first if you want to keep things simple) — but if you see
flicker or glitching on some strips, the buffer is the fix.

<!-- TODO(finn): photo of the wiring inside the base. -->

## 6. Assembly

> [!WARNING]
> **Never put tape on the mirror side.** Tape doesn't bond to the mirror film properly, and pulling
> it off will lift and tear the film. That rules out tape on the outside even temporarily to hold
> things while you work — all taping goes on the bare-acrylic inside faces.

**Work surface:** a clean, flat, soft surface big enough for the six body panels laid side by side
— carpet, or a large sheet of cardboard — so the mirror faces don't get scratched.

**Finding the mirror side:** it can be hard to tell from the faces alone — look closely at the
panel's cut edges, where it's easier to see which side the mirror is on.

**Gluing the seams:** the seams are glued from the outside with UV resin, and it's hard to do
without some resin spilling onto the mirror faces. Work in this order:

1. Run the viscous resin into the seam.
2. Wipe away any resin that has spread onto the faces with a paper towel and isopropyl alcohol —
   uncured resin cleans off easily.
3. Once the resin is sitting neatly in the gap, cure it with the UV torch.

### Step 1 — Lower body

1. Lay the six lower panels side by side **mirror side down**, alternating normal and mirrored
   panels so their long edges meet. The face pointing up is bare acrylic and becomes the inside of
   the crystal.
2. **Tape the panels together along the seams on the upward (bare acrylic) face** — the five seams
   between neighbouring panels. The tape acts as a hinge.
3. Attach the LED strips along the lower seams on the same face (see
   [where the strips go](#4-prepare-the-led-strips)): the three **short** strips on the seams that
   end at the low girdle points, and the lower part of the three **long** strips on the seams that
   end at the high points.
4. Fold the taped panels into a hexagonal tube, mirror side out, and **stand it up in the base**.
   The base socket holds everything in the correct shape.
5. Glue the **final, sixth seam** along the outside with UV resin, clean up and cure (see
   [gluing the seams](#6-assembly)).

### Step 2 — Crown

1. Lay the three crown panels mirror side down and tape their seams together on the bare-acrylic face.
2. Stick the top section of each **long** strip along one of the crown seams on that face, running
   up to the apex.
3. Fold into the pyramid shape and glue the final seam the same way: resin, clean up, cure.

### Step 3 — Join the halves

1. Feed the long strips through and **sit the crown on top of the lower body** — the zig-zag girdle
   edges mate up.
2. Run UV resin along **all of the girdle edges**, clean off any spill with isopropyl alcohol,
   then cure to seal the crown in place.
3. Route all the strip leads down through the wiring hole and connect them to the controller in the base.

### Step 4 — The bottom cap and the base

The cap closes off the bottom of the crystal. **Thread all six strip leads through its centre
hole**, then on through the base's wiring hole to the controller.

The recommended arrangement keeps the crystal removable:

- **Glue the cap to the base's ledge**, not to the crystal. The 0.5 mm clearance lets the crystal's
  panels slide down around it.
- **Don't glue the crystal into the base.** It sits snugly between the cap and the base's collar
  under its own weight, and can be lifted straight off.

With the crystal lifting off a hollow bottom, you can still reach inside to clean it or repair a
strip. A crystal sealed to its cap or base can't be opened again.

> On the original build the cap simply sits loose inside the bottom of the crystal.

<!-- TODO(finn): build photos for each step. -->

## 7. Controller setup

### Pixelblaze (recommended)

In the Pixelblaze **Settings** page:

| Setting | Value |
|---|---|
| LED type | WS2812 / SK6812 / NeoPixel (WS2812B) |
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
