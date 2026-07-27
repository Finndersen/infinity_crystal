# Infinity Crystal sculpture + base

> **Cadabra living project document.** This is the durable source of truth for
> the design — it must survive across many agent sessions, because conversation
> context does not carry over. Update it whenever requirements or decisions
> evolve. Read it first at the start of every session.

## 1. Intent & use case

A tall decorative crystal sculpture assembled from flat laser-cut acrylic panels,
displayed on a 3D-printed hollow pedestal. The crystal is lit from within (LED
strip or controller inside the base cavity). Displayed indoors as an art piece /
ambient lighting fixture.

## 2. Reference material

- `kernel_poc.html` — the original bespoke app this Cadabra project was ported from
  (full geometry + UI in one file). Treat as canonical geometry reference.
- `assembly_design.json` — the saved config that defines the starting dimensions.
- `concept renders/` — early renders showing the intended aesthetic.
- `rhomb.png`, `rhomb_panels.png` — panel layout sketches.
- `cradle_assembled.stl`, `cradle_segment.stl` — prior base iterations.

## 3. Fabrication

- **Crystal** — cut-sheet (laser-cut cast acrylic), 3 mm sheet default.
  Exports: DXF per unique panel shape (zipped) + SVG panel layout + STL.
  Kerf ~0.1–0.2 mm (not currently modelled; panels are sized to core geometry).
- **Base (pedestal)** — FDM 3D print (PLA default).
  Prints as a single piece (no segmentation); requires a large-format bed (≥ 314 × 297 mm at default params). Exports: STL.
  Min wall 5 mm default; overhang on skirt inner is steep — orient inverted or use supports.

## 4. Dimensions & hard constraints

All from `assembly_design.json`:

| Param | Value |
|---|---|
| Crystal height | 1000 mm |
| Bottom:Top ratio | 3 : 1 (girdle at 750 mm) |
| Mid (widest) width | 400 mm |
| Bottom width | 200 mm |
| Facet depth | 8 % |
| Faceting mode | Diamond |
| Sides | 6 |
| Acrylic sheet thickness | 3 mm |
| Base height | 80 mm |
| Wall thickness | 5 mm |
| Collar height | 25 mm |
| Ledge depth (recess) | 20 mm |
| Base flare | 40 mm |
| Socket clearance | 0.1 mm |
| Ledge width | 30 mm |
| Ledge thickness | 5 mm |
| Rib thickness | 5 mm |

Interior cavity: ~230 × 30 mm — meets the LED controller target (≥ 60 × 30 mm).

## 5. Aesthetic

Faceted, geometric, crystalline. Sharp edges, no fillets. Translucent teal/cyan
acrylic (simulated in viewer). Base is matte grey printed plastic with a flared
skirt. Diamond faceting (rhombus panels meeting at the widest girdle) preferred
over triangular mode.

## 6. Geometry / engine decisions (model.js)

Both parts use the **direct** engine (analytic vertex math, no WASM):

- **Crystal** — built as zero-thickness face panels, then optionally thickened
  outward by `sheetThk` for display. The `faces` array (core, zero-thickness)
  drives DXF/SVG panel export and the base section calculation.
  `renderFaces` / `edgeFaces` are the thick-panel display versions.
  The `section(h)` function returns the crystal cross-section at height `h`
  above the seat — consumed by the base to compute collar and skirt profiles.
- **Base (pedestal)** — `dependsOn:['crystal']`; reads `ctx.crystal.bottom`,
  `ctx.crystal.section`, and `ctx.crystal.panelThk`. Builds a COLLAR (thin tube
  hugging the crystal's outer face) and a SKIRT (flared outer shell), joined at
  `footTop`. Modelled as a single closed 2-manifold: one continuous OUTER
  boundary polyline (skirt-outer → collar-outer-upper) and one continuous
  INNER boundary polyline (skirt-inner → collar-outer-lower → ledge →
  bore-wall → top rim), meeting only at the top rim cap (`Ot→It`) and bottom
  rim cap (`SiG→SoG`) — every other loop is shared by exactly two ring bands.
  The skirt-inner wall's ridge loop at `footTop` (`Ofn2`) sits a small finite
  rim width inside the outer skin's loop (`Ofn`) so the wall never pinches to
  zero thickness there (see 2026-07-22 decision log). The ledge (recessed
  support lip) spans `Lin→Is` (not `Lin→Os`), with the collar/skirt wall's own
  bottom closed off via the ledge's own walls, not a separate cap. Ribs
  (`ribThk`) are narrow, full-height vertical fins swept down the inner flare
  wall: the inner-wall loops are resampled (`ribLayout` / `resampleForRibs`) so
  that at each of ~6–12 evenly-spaced angular positions a narrow notch is
  pushed radially inward, and `ringFaces` between the resampled top (`Ofn2`)
  and bottom (`SiG`) loops sweeps those notches into visible ridges. Every
  other loop is resampled with the same layout at depth 0 so all bands keep
  matching correspondence (single manifold). `ribThk=0` skips resampling
  entirely → flat wall, no ribs. Volume estimated with the prismatoid formula
  plus a triangular-prism term per fin.

Key published fields:
- crystal → `{ faces, maxEdge, zg, bottom, section, panelThk, renderFaces, edgeFaces }`
- base → `{ faces, vol, footprint, cavityW, cavityH, fits, seatZ, loops }`

Crystal `transform` raises it by `ctx.base.seatZ` so it appears seated in the base.

## 7. Open questions / TODO

- Decide whether to model the LED strip channel inside the crystal bottom.
- Consider adding a cable exit hole param to the base.
- Engrave panel labels + edge match-marks on the DXF cut files; account for acrylic joint type (currently butt-joint face outlines, no kerf or thickness offset).

## 8. Decision log (newest first)

- 2026-07-22 — Rebuilt `buildBaseGeom` so the base exports as a single
  watertight manifold solid (was 7 disconnected shells with open holes and
  non-manifold edges — face-soup, unprintable as one STL). Still the
  **direct** engine, no kernel/WASM; the fix is purely a re-stitching of the
  same ring-loop geometry:
  - **Collar-tube bottom / ledge, seatZ**: the collar wall's bottom rim
    (`Is@seatZ`) used to hang open (no cap), while the ledge floor
    (`Os→Lin`) separately made `Os@seatZ` non-manifold (shared by 3 bands:
    collar-outer-lower, ledge-top, ledge-outer-wall). Fixed by re-routing the
    ledge to span `Lin→Is` (not `Lin→Os`) and rehoming collar-outer-lower to
    the ledge's own outer wall — the inner boundary now runs as ONE
    continuous polyline (bore-wall → `Is` → ledge-top → ledge-inner-wall →
    ledge-bottom → ledge-outer-wall → `Os` → collar-outer-lower), so `Is` and
    `Os` are each shared by exactly 2 bands and the collar tube's bottom is
    sealed without a separate cap face.
  - **footTop knife edge**: the 2026-06-29 "single sharp corner" design
    pinched the skirt-inner wall and the collar-outer-lower wall onto the
    exact same loop (`Ofn`) that the outer skin (skirt-outer +
    collar-outer-upper) also used — 4 bands sharing one loop, and the wall
    thickness going to **zero** exactly there (non-manifold and physically
    unprintable, regardless of the STL check). Fixed by giving the two
    inner-facing walls their own ridge loop, `Ofn2 = offsetPoly(sFoot,
    cl+wall-rimW)`, offset radially inward of `Ofn` by a finite rim width
    (`rimW = min(wall*0.4, wall-0.5)`, ≈2 mm at default `wall=5`). The outer
    skin keeps its sharp corner at `Ofn`; the inner wall now corners at
    `Ofn2`; the two boundaries simply no longer touch at `footTop`, and the
    wall has finite (≈2 mm) thickness there instead of zero. This is a
    necessary, deliberate design change, not a cosmetic one — a
    zero-thickness edge cannot be sliced or printed.
  - **Ribs**: reworked from 6 free-floating closed prisms (which only
    interpenetrated the collar wall, contributing extra disconnected shells)
    into narrow, clearly-visible full-height vertical FINS swept down the
    inner flare wall. Implementation: `ribLayout` picks ~6–12 evenly-spaced
    angular positions (phase-shifted off the base polygon's own vertices);
    `resampleForRibs` walks each loop edge and, at each rib position, inserts
    a shoulder–ridge–shoulder notch with the ridge apex pushed radially inward
    by a visible depth (`2·ribThk+3` mm). The SAME layout is applied to every
    loop of the base — but only the two inner-wall loops (`Ofn2`@footTop and
    `SiG`@0) carry a non-zero depth; all other loops are resampled at depth 0
    (geometrically unchanged, just extra colinear vertices) so all bands keep
    matching vertex correspondence and the whole part stays a single manifold.
    `ringFaces` between the two ridged wall loops then sweeps the notches into
    real fins. (An earlier same-day attempt folded each rib into a single
    shallow apex per coarse wall segment — watertight, but the ~3 mm bulge
    over a ~100 mm span read as a flat faceted face, so it was replaced by the
    resampled-ridge approach.) `ribThk=0` skips resampling entirely → flat
    wall, no ribs. Rib volume added as a triangular-prism term per fin.
  - Net effect: `node exports/base_geom_check.mjs base` now reports `shells:
    1`, `boundary edges: 0`, `non-manifold edges: 0`, `SINGLE WATERTIGHT:
    YES` at default params (was 7 shells, 6 boundary, 12 non-manifold); the
    exported STL (`exports/export_stl.mjs` → `exports/analyze_stl.mjs`) is
    also watertight (1 shell, 0 boundary, 0 non-manifold).
    Volume at defaults rose from ≈333 cm³ to ≈418 cm³ (same order of
    magnitude) — the increase is the real material now present at the
    finite-thickness footTop rim and the rib fins, both of which the old
    formula either mis-modelled (zero-thickness edge) or double-subtracted
    (free-floating prisms). Also corrected the `baseH` param default 75 → 80 mm
    to match §4/§3 and the 2026-06-29 decision ("cavity exactly 230 × 30 mm,
    `fits: true`"): the shipped default had drifted to 75 mm, giving a 25 mm
    cavity (`fits: false`) that undershot the ≥30 mm LED-controller target. At
    `baseH=80` the base now reports `fits: yes`, cavity ≈226 × 30 mm.

- 2026-07-01 — Replaced the ad-hoc `$85/m²/mm-thickness` acrylic cost estimate
  with a real cutter quote: **£200/m² of each panel's rectangular bounding
  box** (not its actual cut area — a triangle costs the same as the rectangle
  it's cut from). Confirmed against quoted prices: 100×100=£2, 200×100=£4,
  200×200=£8, 400×200=£16 — all exactly `bbox_area_mm² × 0.0002`. Each panel is
  priced on its own bounding box and summed (no shared-sheet nesting/packing —
  that would give a lower, more realistic total but is a materially bigger
  algorithm; deferred). `panelBBoxArea()`/`flattenFace()` added to `model.js`,
  mirroring the runtime's DXF/SVG-export flatten projection. New "Bounding-box
  area (cut cost)" metrics row added alongside the existing (unchanged)
  actual-area "Sheet area" row, which still drives the mass estimate. Note: the
  runtime hardcodes a `$` prefix on all cost rows, so the UI shows this GBP
  figure as `$` — not fixed, since that's shared plugin behavior affecting the
  base's PLA cost too.

- 2026-07-01 — Upgraded Cadabra runtime 1.0.1 → 2.0.0 (major). Migrated
  `model.js` per the breaking change: each part's `estimate(out,p,ctx) →
  {cost, rows}` split into `metrics(out,p,ctx) → rows` (the old `rows`,
  minus the manually-duplicated cost line) and `cost(out,p,ctx) →
  {value, label}` (the old `cost`, now auto-appended as a row and rolled
  into the assembly BOM total by the runtime). The base part's print
  material is no longer a global picker (`ctx.printMat`) — it now declares
  `materials:['pla','petg','abs']` and reads the selection as `p.material`.
  `index.html` was replaced wholesale by `upgrade_runtime.mjs` (it ships
  no project-specific customizations, so nothing was lost) — the old
  global "Print material" `<select>` is gone, replaced by a per-part
  Material control the runtime auto-renders for any part with
  `materials:[]`.

- 2026-06-30 — Added a calculated "LED strip length" row to the crystal
  estimate (diamond mode only): `3×(panel B long edge) + 3×(diamond panel long
  edge) + 3×(panel B 2nd-longest/other vertical edge)`. Panel A = the diamond
  (apex-to-girdle) quad, panel B = the vertical (base-to-girdle) quad — these
  are the two unique panel shapes per repeat unit, matching the alphabetic
  group labels (`String.fromCharCode(65+...)`) assigned by face push order in
  the DXF/SVG export grouping. Computed once per repeat unit in `buildCrystal`
  (`panelMeasure` on the crystal output) since all repeat units are congruent
  by rotational symmetry.

- 2026-06-30 — Bottom cap panel raised into the crystal interior. Added `capZ` param (default 50 mm) so the bottom hexagonal face sits at a configurable height above z=0 rather than flush with the bottom edges of the vertical panels. Vertical panel edges remain at z=0 and rest on the base ledge; the cap floats inside the socket. Used `section(capZ)` to correctly size the cap polygon at the chosen height (crystal widens toward the girdle, so the cap cross-section differs from the z=0 outline).

- 2026-06-29 — Removed horizontal ledge at skirt/collar junction. Previously `SoT = offsetPoly(sFoot, cl+2*wall)` created a one-wall-wide horizontal shelf where the flared skirt met the collar outer. Replaced: skirt outer now tapers directly to `Ofn` (collar outer) at `footTop`, giving a single sharp corner rather than a step. Volume formula updated accordingly.
- 2026-06-29 — Base prints as a single piece (no segmentation). Requires large-format bed. Fabricator confirmed 757 mm acrylic panel edge is within stock capability.
- 2026-06-29 — baseH raised to 80 mm and ribThk to 5 mm. Base cavity now exactly 230 × 30 mm (`fits: true`).
- 2026-06-29 — Fixed crystal bottom panel winding bug: the `bottom` polygon was
  CCW from above, which after `thickenPanels` flipped the normal inward — both
  main faces were back-face culled and the panel was invisible. Fix: reversed
  polygon before push. Panel is now visible (bright teal hex face inside the
  crystal base).
- 2026-06-29 — Extended base fins from `footTop` to `baseH` (full collar
  height). Previously fins ended exactly at the skirt/collar junction (`footTop`),
  touching the collar at only one corner point. Now use 4-vertex prism
  (A=skirt-inner z=0, B=collar-outer z=seatZ-ledgeThk, C=Ofn z=footTop,
  D=Ot z=baseH) so two faces lie flush against the collar outer.
- 2026-06-28 — Scaffolded as Cadabra project; geometry ported verbatim from
  kernel_poc.html; defaults set from assembly_design.json (midW 400 not 420).
  Both parts use `direct` engine — geometry is entirely planar/prismatic, no
  fillets or booleans needed.
- 2026-06-28 — Project scaffolded.

---

_See [README.md](README.md) for how to open and use the app._
