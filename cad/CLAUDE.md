# Infinity Crystal sculpture + base — Cadabra project

This folder is a **Cadabra** parametric CAD project — run every command below from inside
`cad/`. The Cadabra plugin ([Finndersen/cadabra](https://github.com/Finndersen/cadabra)) is
checked out at `~/projects/cadabra` on the author's machine. The user opens `index.html` in a
browser (no server needed) and interacts with sliders; you interact with the
project by editing files and using the agent hook and scripts below.

- `model.js` — the parametric geometry. **The file you edit in the common case.**
- `PROJECT.md` — the living design document. Read it first every session.
- `index.html` — the app entry point (project-owned copy).
- `runtime/` — the Cadabra engine: `runtime.js`, `kernel.js`, `theme.css`
  (project-owned copies — see "Custom runtime changes" below).

## Every session: start here

1. Read `PROJECT.md` — design intent, constraints, decisions, open questions.
2. Read `model.js` — understand the current geometry and parameters.
3. Check the runtime version:
   ```
   node ~/projects/cadabra/plugin/scripts/upgrade_runtime.mjs --dir . --check
   ```
   - **Exit 0:** runtime is current — proceed with your work.
   - **Exit 1:** a newer runtime is available. Read the changelog output printed
     by the script, summarise the changes to the user, and ask if they want to
     update. If yes, activate the **`update-project`** skill to apply it.

## Making changes

- **Geometry / code** — edit `model.js`, then tell the user to click
  **Reload** in the browser to apply.
- **Parameter defaults (or a param's min/max/step)** — editing a `default:` in
  `model.js` is **NOT enough for the user to see it**. The runtime persists the
  user's slider values in browser `localStorage` (key `cadabra_<name>_v1`) and,
  on every load, overlays that saved state on top of the model.js defaults
  (`loadState()` in `runtime/runtime.js`) — so a plain **Reload** keeps their old
  values and silently shadows your new defaults. Whenever you change a default
  (or want the user to see new default proportions), explicitly tell them to
  click **"Reset all"** in the sidebar — that reinitialises every param to the
  model.js defaults. (Reload alone applies code/geometry changes but not new
  defaults.) `verify.mjs`/screenshots run in a fresh headless browser with empty
  `localStorage`, so they always render the model.js defaults; a mismatch
  between what you verify and what the user sees almost always means stale
  persisted state on their side, not a bad build.
- **Fabrication format** — update `fab`, `exports`, `engine` in `model.js`;
  note the decision in `PROJECT.md`.
- **Dimensional inspection** — use the agent hook in the browser console:
  `window.__app.report()` returns bbox, volume, cavity dims, and published values
  per part. `window.__app.getState()` returns current slider values.
- **Verification & screenshots** — `verify.mjs` gates the project (app boots, agent
  hook intact, last build error-free, printed parts watertight) and captures a
  render. Add `--no-fail` to screenshot a known-broken state without a nonzero exit:
  ```
  node ~/projects/cadabra/plugin/scripts/verify.mjs ./index.html
  node ~/projects/cadabra/plugin/scripts/verify.mjs ./index.html --out shot.png --view iso [--part <id>]
  ```
  Verify against the **saved design**, not schema defaults — they drift apart:
  `--config <saved.json>`. Kernel parts fetch OpenCASCADE WASM from CDN before
  their first solve; raise `--solve-timeout` on a slow link.
- **Sandbox note:** `verify.mjs` launches a headless browser via Playwright. If it
  fails with a permission or operation-not-permitted error, re-run it with the
  Claude sandbox disabled.

## Project-specific notes

- **Saved design** — `designs/as_built.json` is the crystal that was built; the model's
  slider defaults match it. Verify against it:
  ```
  node ~/projects/cadabra/plugin/scripts/verify.mjs ./index.html --config designs/as_built.json --out shot.png --view iso
  ```
- **Fabrication exports** — `exports/` holds the as-built files. If the design changes,
  re-export and keep `exports/crystal_panels_dxf/` consistent: the runtime emits one `PB`
  DXF, the mirrored copy (`panel_PB_mirrored_x3.dxf`) is made by mirroring it, and
  `cutlist.txt` is hand-maintained.
- **Panel holes** — the bottom cap's wiring hole uses `face.holes` (runtime ≥ 2.5.0), which the
  DXF/SVG exports and cut list cut as circles. Regenerate the panel DXFs headlessly with
  `window.__app.exportBlob('crystal','dxf')`.
- **Public docs** — `README.md` here and `../docs/BUILD.md` describe dimensions, exports and
  the viewer for other builders; keep them in sync with model changes.

## Custom runtime changes

`index.html` and the files in `runtime/` are **project-owned copies** — you can
edit them directly if the user needs something the standard framework does not
support: a custom UI control, a new export format, a bespoke rendering mode, extra
sidebar content, etc. Treat them as ordinary code files. The only invariant: keep
`window.__app` (especially `screenshot()`) intact — it is the agent's eyes on
the live model. After any runtime edit, re-run `verify.mjs` to confirm.

<!-- cadabra-runtime-version: 2.5.0 -->
