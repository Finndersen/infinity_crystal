# Infinity Crystal — Parametric CAD

<p align="center">
  <img src="../docs/images/cad-viewer.png" alt="The Infinity Crystal in the parametric CAD viewer" width="85%">
</p>

A browser-based parametric model of the crystal and its pedestal, built with
[Cadabra](https://github.com/finndersen/cadabra). Change any dimension with a slider and the
crystal panels and the 3D-printed base are regenerated live — then export fabrication-ready files.

## Quick start

1. Open **`index.html`** in Chrome, Edge or Firefox (double-click it — no install or server needed).
2. Drag the sliders in the sidebar. The defaults are the **as-built** design.
   The browser remembers your slider values between visits — click **Reset everything** to
   return to the defaults.
3. Switch to the **Export** tab to download files.

> The first load fetches three.js and the OpenCASCADE geometry kernel from a CDN, so it needs an
> internet connection, and the base can take 30–60 s to build the first time.
> If your browser blocks `file://` access, run `npx serve .` in this folder and open the URL it prints.

## What you can change

| Part | Parameters |
|---|---|
| **Crystal** | Total height, bottom:top ratio, girdle (widest) width, bottom width, facet depth, diamond or triangle faceting, 4/6/8 sides, acrylic sheet thickness, bottom-cap edge clearance and wiring-hole diameter |
| **Base** | Height, wall thickness, collar height, ledge depth/width/thickness, flare, socket clearance, rib thickness, print material |

The sidebar also shows live metrics: panel sizes, total LED strip length, sheet area, an acrylic
cutting-cost estimate, base volume, mass and filament cost, and whether the controller fits in the
base cavity.

**Save config / Load config** stores and restores a design as JSON.
[`designs/as_built.json`](designs/as_built.json) is the exact configuration that was built.

## Exports

| Part | Formats | Use |
|---|---|---|
| Crystal | **DXF** (one per unique panel, zipped, with cut list; includes the cap's wiring hole), SVG layout, STL | Laser cutting |
| Base | **STL**, STEP | 3D printing / further CAD work |

Pre-exported files for the as-built design are in [`exports/`](exports/):

- [`exports/crystal_panels_dxf/`](exports/crystal_panels_dxf/) — panel DXFs + `cutlist.txt`
- [`exports/base.stl`](exports/base.stl) — the pedestal

> [!IMPORTANT]
> The DXF export produces one file per unique panel shape. The lower body panels need **half cut
> as a mirror image** so the mirror film faces the same way on all six — the included
> `panel_PB_mirrored_x3.dxf` was made by mirroring the exported panel. If you export a custom
> design, mirror the `PB` panel yourself for three of the six cuts. See
> [docs/BUILD.md](../docs/BUILD.md#panels-laser-cut).

## How the model works

- **Crystal** — analytic geometry: the panels are computed directly as flat polygons, then
  thickened for display. The crystal publishes its cross-section at any height for the base to use.
- **Base** — built as a real B-rep solid with OpenCASCADE (via [replicad](https://replicad.xyz)) in
  a Web Worker: a collar that hugs the crystal's true outer silhouette with a uniform clearance, a
  flared skirt, a recessed seat ledge with a wiring hole, and six buttress ribs. The result is
  verified watertight, so it slices cleanly.

[`PROJECT.md`](PROJECT.md) is the full design document: intent, dimensions, engine decisions and
a detailed log of every geometry problem solved along the way.

## Files

| Path | What |
|---|---|
| `index.html` | App shell — open this |
| `model.js` | The parametric geometry and parameter schema |
| `runtime/` | Cadabra engine: UI, rendering, exports (`runtime.js`), geometry kernel (`kernel.js`), styles |
| `designs/` | Saved design configs |
| `exports/` | Pre-exported fabrication files |
| `concept-renders/` | Early design exploration renders |
| `PROJECT.md` | Design document and decision log |
| `CLAUDE.md` | Instructions for AI coding agents working on the model |
