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

- `designs/as_built.json` — the saved config of the crystal that was actually built; the
  model's slider defaults match it.
- `exports/` — fabrication files exported from the as-built design (panel DXFs + cut list,
  base STL).
- `concept-renders/` — early renders showing the intended aesthetic and earlier base concepts.
- `../docs/BUILD.md` — the public build guide (materials, assembly order, wiring).
- `../pixelblaze/` — LED patterns and the phone remote that run on the finished crystal.
- (Historical: the model was ported from a bespoke single-file app, `kernel_poc.html`, which is
  not part of this repo.)

## 3. Fabrication

- **Crystal** — cut-sheet (laser-cut cast acrylic), 3 mm sheet default.
  Exports: DXF per unique panel shape (zipped) + SVG panel layout + STL.
  Kerf ~0.1–0.2 mm (not currently modelled; panels are sized to core geometry).
- **Base (pedestal)** — FDM 3D print (PLA default).
  Prints as a single piece (no segmentation); requires a large-format bed (≥ 314 × 297 mm at default params). Exports: STL.
  Min wall 5 mm default; overhang on skirt inner is steep — orient inverted or use supports.

## 4. Dimensions & hard constraints

As built (`designs/as_built.json` — also the model defaults):

| Param | Value |
|---|---|
| Crystal height | 900 mm |
| Bottom:Top ratio | 2.6 : 1 |
| Mid (widest) width | 380 mm |
| Bottom width | 190 mm |
| Facet depth | 8 % |
| Faceting mode | Diamond |
| Sides | 6 |
| Acrylic sheet thickness | 3 mm |
| Base height | 75 mm |
| Wall thickness | 5 mm |
| Collar height | 25 mm |
| Ledge depth (recess) | 20 mm |
| Base flare | 40 mm |
| Socket clearance | 0.2 mm |
| Ledge width | 30 mm |
| Ledge thickness | 5 mm |
| Rib thickness | 4 mm |
| Base material | PETG |

Interior cavity at these values: ~225 × 25 mm (reported "tight" against the ≥ 60 × 30 mm
controller target — the as-built electronics fit).

Panel cut list: PA ×3 (crown, 345 × 280 mm), PB ×6 (lower body, 665 × 159 mm — **3 cut
mirrored** so the one-sided mirror film faces the same way when alternate panels are flipped to
be joined), PC ×1 (bottom cap, 174 × 163 mm).

## 4b. LED & controller hardware

- **Controller:** ElectroMage **Pixelblaze V3** + **Sensor Expansion Board** (microphone / 32-band FFT audio reactivity, `energyAverage`, `frequencyData[32]`, `maxFrequency`, `maxFrequencyMagnitude`).
- **LED strip:** High-density **2.7 mm wide, 160 LED/m addressable COB strip**.
- **Topology & wiring:** **6 strips wired in parallel** (shared data line, all starting from `index = 0` at the base and running upward):
  - **3 short strips (60 cm each)** — run up the 3 shorter vertical seams of the lower half of the crystal (base → lower girdle vertices).
  - **3 long strips (106 cm each)** — run up the 3 taller vertical seams and continue up the 3 upper diamond ridges to meet at the apex tip.
- **Pixelblaze mapping mode:** **Default 1D mode** (correct for parallel wiring, where all 6 strips share one logical address space). `pixelCount` should be set to match a **106 cm** long strip (~170 LEDs if 1:1 addressable, or matching the strip's IC/segment count).
  - Normalized position `pct = index / pixelCount` (`pixelCount = 170` at 160 LED/m):
    - `0.000 → 0.566` (`0–60 cm`, LEDs `0–95`) — all **6 lower vertical ribs** (3 short + 3 long).
    - `0.566 → 0.708` (`60–75 cm`, LEDs `96–119`) — upper lower-body section of the **3 longer ribs** up to the top girdle vertices.
    - `0.708 → 1.000` (`75–106 cm`, **last 31 cm ≈ 50 LEDs**, indices `120–169`, `CROWN = 75 / 106`) — the **3 upper diamond crown ridges** converging to the apex tip (`1.0`).
- **Custom patterns:** Stored in `../pixelblaze/patterns/` (chill ambient + sound-reactive party packs tuned for this exact 6-parallel / 0.566 crown split topology).

## 5. Aesthetic

Faceted, geometric, crystalline. Sharp edges, no fillets. Translucent teal/cyan
acrylic (simulated in viewer). Base is matte grey printed plastic with a flared
skirt. Diamond faceting (rhombus panels meeting at the widest girdle) preferred
over triangular mode.

## 6. Geometry / engine decisions (model.js)

The two parts use **different engines**:

- **Crystal** — **direct** engine (analytic vertex math, no WASM). Built as
  zero-thickness face panels, then optionally thickened outward by `sheetThk`
  for display. The `faces` array (core, zero-thickness) drives DXF/SVG panel
  export and the base section calculation. `renderFaces` / `edgeFaces` are the
  thick-panel display versions. The `section(h)` function returns the crystal
  cross-section at height `h` above the seat — consumed by the base to compute
  collar and skirt profiles.
- **Base (pedestal)** — **kernel** engine (replicad / OpenCASCADE WASM; see
  `runtime/kernel.js`). `dependsOn:['crystal']`; reads `ctx.crystal.bottom`,
  `ctx.crystal.section`, `ctx.crystal.panelThk`. The direct engine has no
  boolean union, so it could only emit the base as a face-soup that was never
  reconciled into one solid (7 shells, open + non-manifold edges — see
  2026-07-22 / 2026-07-27 log). The base is now built from real B-rep booleans
  and is watertight *by measurement*, not assumption.
  Same thin-shell design as before, reproduced as three overlapping solid
  bodies that are fused (`buildBaseGeom` precomputes every profile polygon on
  the main thread and passes them as plain arrays into `runInWorker`, which may
  reference only `(replicad, p)`):
  - **COLLAR** — thin crystal-hugging tube, `seatZ→baseH`: outer loft
    `Os→Ofn→Ot` minus inner loft `Is→Ifn→It` (bored through the top).
  - **SKIRT** — thin flared shell, `0→footTop`: outer loft `SoG→Ofn` minus
    inner loft `SiG→Ofn2` (open at the base).
  - **LEDGE** — recessed seat plate (annulus `Os→Lin`) with a central **wiring
    hole** (`Lin`) punched through it — a genuine tunnel connecting the socket
    to the under-ledge cavity (the on-disk STL is therefore genus-1, χ=0, still
    a single closed watertight solid).
  - **RIBS** (`ribThk`) — 6 buttress gussets (one per base-polygon corner) filling
    the cavity pocket bounded by the flare inner face, the collar/ledge outer face
    and the ledge underside. Each is a 6-point profile in the corner's radial
    `(r,z)` plane — flare@0 → flare@`footTop` → `Ofn`@`footTop` → `Os`@`seatZ` →
    `Os`@`ledgeBot` → shelf inner edge@`ledgeBot`, closing diagonally back down —
    drawn on the `XZ` plane and rotated to its azimuth. Rather than fusing fins
    onto the body (which fails — see below), each is **carved OUT of the skirt's
    interior cutter** (`skirtInner.cut(fin)`), so it's left behind as solid
    material integral to the skirt. Containment and flushness come from the
    boolean, not from tuning: the outer edge is pushed `ribM≈2 mm` *past* the flare
    so `skirtOuter` clips it exactly at the outer skin (flush, no gap, never proud
    of the outer face, and embedded along its full height — which is what welds it
    in); the inner edge is pushed `ribI≈1 mm` *into* the collar/ledge so that fuse
    joins overlapping volumes (`ribI < wall`, so the fin stays inside the collar
    wall and never intrudes into the crystal socket).
    Every profile radius is sampled **across the fin's full width** (`acrossFin`),
    not just along its centre line: a fin is a flat slab, so its faces are planes at
    one radius while the profile curves away off-axis. Take the `min` for a face the
    fin must penetrate (collar/ledge outer) and the `max` for an edge it must not
    overshoot (shelf inner, flare inner). Centre-line-only sampling under-reaches at
    sharp corners, where the profile recedes fastest — at the default config the
    off-axis drop is 1.55 mm at the sharp corners vs 0.76 mm at the shallow ones, so
    a fixed 1 mm push left the sharp corners short and visibly unfused while the
    shallow ones looked fine. `ribThk=0` ⇒ no ribs.
    The pocket does **not** stop at the shelf: above `seatZ` it continues between
    the collar outer face and the flare inner face, closing only where those two
    converge just below `footTop`. Capping the fin at `seatZ` leaves exactly that
    triangle unfilled, so the fin follows the collar outer face all the way up.
    The pocket is bounded by the flare's **inner** face, so the outer edge tracks
    the `SiG→Ofn2` (skirt-inner) loft — sampling the outer `SoG→Ofn` wall instead
    leaves the rib short of the flare, because the inner wall flares out faster
    going down.
  The collar/skirt profiles are offset from the crystal's **true outer silhouette**
  (`G.outerSection(h)` — a slice through the 3 mm-thick outer faces) by `clear`
  alone, NOT from the analytic section by `clear+panelThk`. A flat radial
  `+panelThk` over-reserves on tilted facets (panels thicken along their normals,
  so their radial bulge is only `panelThk·|n_xy|`), which showed up as a visible
  socket gap; hugging the sliced outer silhouette gives a uniform `clear`
  perpendicular gap on every facet.
  Skirt/collar overlap at the `footTop` rim and the ledge overlaps the collar
  bottom (both robust fuses of overlapping volumes); the ribs are subtractive so
  they never rely on a fuse. Volume/mass come straight from OCC (`out.volume`),
  not an analytic estimate.

Key published fields:
- crystal → `{ faces, maxEdge, zg, bottom, section, outerSection, panelThk, renderFaces, edgeFaces }`
  (`outerSection(h)` = the true 3 mm-thick outer silhouette at height `h`, sliced
  from the thickened outer faces; the base offsets its collar from this by `clear`)
- base → `{ geometry, edges, volume, mesh, blobSTL, blobSTEP }` (from the kernel)
  merged with `{ footprint, cavityW, cavityH, fits, seatZ }` (published for the
  crystal's placement and the metrics rows)

Crystal `transform` raises it by `ctx.base.seatZ` so it appears seated in the base.

## 7. Open questions / TODO

- Decide whether to model the LED strip channel inside the crystal bottom.
- Engrave panel labels + edge match-marks on the DXF cut files; account for acrylic joint type (currently butt-joint face outlines, no kerf or thickness offset).

## 8. Decision log (newest first)

- 2026-12-06 — **Bottom cap gets a wiring hole and edge clearance.** On the real build the
  fabricator cut a ~20 mm centre hole in the cap (panel C) so the six LED leads can pass
  through, and the cap fits tight against the panels. New crystal params `capHole` (Ø, default
  20 mm) and `capClear` (inset, default 0.5 mm): the cap outline is `offsetPoly(section(capH),
  -capClear)`, so it can be glued to the base ledge and the crystal slides down around it and
  stays removable (crystal itself not glued to the base). The hole is export-only metadata on the
  face (`face.holes`), emitted as a DXF `CIRCLE`, in the SVG layout, the export-tab preview and
  the cut list; the 3D view still draws a solid cap. That support was added to the Cadabra
  runtime upstream (runtime 2.5.0, which also lets `exportBlob(id,'dxf')` regenerate cut files
  headlessly) and the project was upgraded to it. Re-exported `panel_PC_x1.dxf` (173 × 162 mm + Ø20); PA/PB exports unchanged.

- 2026-12-06 — **Repo reorganised for public release.** The CAD project moved into `cad/`
  (Pixelblaze material into `../pixelblaze/`, build guide into `../docs/`). The as-built config
  (`exports/assembly_design2.json`) became `designs/as_built.json`, and the model's slider
  defaults were changed from the original 1000 mm concept to the as-built values (§4) so the
  viewer opens on what was actually made. Stale configs, the DXF zip and a duplicate render were
  removed. The `PB` DXFs were renamed `panel_PB_x3.dxf` / `panel_PB_mirrored_x3.dxf` to match the
  cut list (3 + 3). `scripts/probe_base.mjs` was removed: the plugin's `verify.mjs` now
  covers it (`--config designs/as_built.json`, `--part base`, `--out`, `--solve-timeout`
  survives the kernel cold boot), and `CLAUDE.md` was regenerated from the current plugin
  template. The Pixelblaze device backup is no longer tracked (kept locally only).

- 2026-11-30 — **Documented final LED strip & Pixelblaze hardware + created custom pattern collection (`patterns/`).**
  - Final lighting uses a **Pixelblaze V3 + Sensor Expansion Board** driving **6 strips in parallel** of **2.7 mm 160 LED/m COB strip**: 3 × 60 cm strips up the lower short seams and 3 × 106 cm strips running all the way up the long seams to the apex tip.
  - Kept Pixelblaze in **1D mode** (all 6 parallel strips share one data line, giving natural 6-way vertical symmetry below `pct ≈ 0.566` and 3-way diamond crown convergence above `0.566`). Created chill ambient and sound-reactive party patterns in `patterns/` tailored specifically to this geometry.

- 2026-07-29 — **Fixed the socket clearance and reworked the ribs.**
  - *Clearance.* The collar showed a visible gap (~2 mm) despite `clear=0.2`.
    Root cause: profiles were offset from the analytic (zero-thickness) section by
    `clear+panelThk`, a flat *radial* offset. But panels thicken along their facet
    normals, so their radial bulge is only `panelThk·|n_xy|` (≈0.6·thk on the
    tilted lower facets, varying per facet) — a uniform radial `+thk` can only fit
    the steepest facets and is loose on the rest. Fix: crystal now exposes
    `outerSection(h)` (a horizontal slice through the real 3 mm-thick outer faces,
    reconstructed as sharp seam corners); the collar/skirt offset from *that* by
    `clear` alone → uniform 0.2 mm perpendicular gap on every facet (verified
    numerically). Panels stay thickened outward (joined at inner edges) as before.
  - *Ribs.* Additive fin-fusing never welded (the fin's outer edge runs parallel
    to the skirt wall → coincident faces → OCC returns a compound, `shells>1`).
    Switched to **subtractive**: fins are carved out of the skirt's interior
    cutter, leaving them as integral skirt material, and reshaped as gussets that
    fill the pocket between the flare inner face, the ledge/collar outer face and
    the ledge underside (§6).
  - *The `radiusAt()` sign bug — root cause of every rib symptom.* The ray/segment
    solve had `s` negated, so the `s>0` test picked edges *behind* the ray and
    returned the **opposite** side's radius. The base hexagon alternates long/short
    corners every 60°, and 180° is an odd multiple of 60°, so every sample landed
    on the wrong corner type: long corners got the short radius (rib fell short of
    the flare ⇒ the visible gaps, "half the ribs don't attach") and the shelf-edge
    sample was likewise swapped (tip too small ⇒ "extends beyond the shelf edge").
    One sign fixed all of it. **Lesson:** the same helper had been copied into the
    measurement scripts, so they agreed with the model and both were wrong — what
    caught it was cross-sectioning the *exported mesh*, which shares no code with
    the model. Verify against the artifact, not a reimplementation.
  - *Sample across the fin's width, not along its centre line.* A fin is a flat
    slab — its faces are planes at a single radius — but the profile it meets curves
    away off-axis, fastest at the sharpest corners. Sampling only on the centre line
    made a fixed 1 mm push-in under-reach at the sharp corners (off-axis drop
    1.55 mm) while working at the shallow ones (0.76 mm), leaving a visible unfused
    ledge on half the fins. `acrossFin()` now samples both fin edges too: `min` for
    a face to penetrate, `max` for an edge not to overshoot. Same failure mode as
    the shelf-edge tip, same fix — this is the *third* symptom traced to sampling a
    curved profile at a single angle, so treat "flat slab meets curved profile" as
    always needing a width-aware sample.
  - *The pocket continues above the shelf.* Capping the fin at `seatZ` left a
    triangular void bounded by the fin's top edge, the collar's outer face and the
    flare's inner face — the pocket only closes where collar-outer and flare-inner
    converge (≈`footTop`−2 at the default config). The profile now runs up the
    collar outer face to `footTop`, filling it.
  - Result, measured on the exported `base.stl` at the real design config: radial
    solid spans at each rib azimuth are a **single continuous span** from the shelf
    inner edge (below the shelf) or the collar outer face (above it) out to the
    outer skin, at every height from `z=0` to `footTop` — no gaps anywhere. Inner
    ends land exactly on `Lin`; off-corner rays still show only the plain walls with
    the pocket void between them, confirming ribs exist at corners only.
    `shells:1, boundary:0, non-manifold:0`, on-disk STL included.
  - Added `scripts/probe_base.mjs` (model-specific headless kernel probe:
    manifold + report + screenshot + STL export; survives the cold-boot the
    generic `verify.mjs` can't). Takes `CONFIG=exports/assembly_design2.json` to
    drive the **real saved design** rather than schema defaults — the two differ
    (`baseH` 75 vs 80, `ribThk` 4 vs 3, …), so verify against the config.

- 2026-07-27 — **Migrated the base to the kernel (replicad/OCC) engine.** The
  2026-07-22 direct-engine re-stitch produced a valid-on-paper manifold but the
  ribs still read as faceted flare faces and hand-stitching thin shells into a
  guaranteed-watertight solid was fragile. Rebuilt `buildBaseGeom` as an async
  kernel part: same thin-shell design (flared skirt + crystal-hugging collar +
  recessed ledge + wiring hole + 6 buttress ribs), now assembled from real
  boolean lofts/cuts/fuses in `runInWorker` (§6). Key points:
  - Watertightness is now **measured, not assumed**: `window.__app.manifold()`
    runs the same weld-and-classify analysis on the kernel's OCC `mesh` as it
    does on analytic `faces`. Verified end-to-end — in-memory mesh *and* the
    exported `exports/base.stl` both report `shells:1, boundary:0,
    non-manifold:0` (4430 tris; genus-1 for the wiring tunnel).
  - **Ribs must overlap, not touch.** OCC `fuse` silently absorbs/drops a body
    that only touches the shell at a face/edge (the same "not boolean-joined"
    failure class, one layer down). Each fin now pokes a small bounded amount
    into the ledge slab and skirt wall so it welds. Cut from 12→6 ribs (one per
    primary direction) — faithful to the original and ~halves the boolean cost.
  - Base now exports **STEP + STL** (watertight B-rep). `exports/base.stl`
    regenerated at preview mesh tolerance (0.05 mm) — `blobSTL()`'s default
    tessellation produced a 64 MB / 300k-triangle file, fixed in `kernel.js`.
  - Runtime additions (also to be upstreamed): `out.mesh` exposed from the
    kernel; `manifold()` measures kernel parts; `window.__app.exportBlob(id,
    fmt)` regenerates an export headlessly.
  - Note: first kernel solve is a cold ~30–60 s (CDN replicad + OCC WASM, no
    browser cache). `verify.mjs`'s fixed timeouts can't survive that yet — see
    the framework-improvement notes for `~/projects/cadabra`.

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

_See [README.md](README.md) for how to open and use the app, and [../docs/BUILD.md](../docs/BUILD.md) for the physical build._
