# Infinity Crystal sculpture + base — Cadabra project

This folder is a **Cadabra** parametric CAD project (run commands from inside `cad/`).
Cadabra tooling lives at `~/projects/cadabra/plugin` on the author's machine. The user opens `index.html` in a
browser (no server needed) and interacts with sliders; you interact with the
project by editing files and using the agent hook and scripts below.

- `model.js` — the parametric geometry. **The file you edit in the common case.**
- `PROJECT.md` — the living design document. Read it first every session.
- `runtime.js`, `index.html`, `theme.css`, `kernel.js` — the Cadabra engine
  (project-owned copies — see "Custom runtime changes" below).

## Every session: start here

1. Read `PROJECT.md` — design intent, constraints, decisions, open questions.
2. Read `model.js` — understand the current geometry and parameters.
3. Check the runtime version:
   ```
   node ~/projects/cadabra/plugin/scripts/upgrade_runtime.mjs --dir . --check
   ```
   - **Exit 0:** runtime is current — proceed with your work.
   - **Exit 1:** a newer runtime is available. Tell the user what changed
     (the script prints the changelog) and ask if they want to update. If yes,
     activate the **`update-project`** skill to apply it.

## Making changes

- **Geometry / parameters** — edit `model.js`, then tell the user to click
  **Reload** in the browser to apply.
- **Fabrication format** — update `fab`, `exports`, `engine` in `model.js`;
  note the decision in `PROJECT.md`.
- **Dimensional inspection** — use the agent hook in the browser console:
  `window.__app.report()` returns bbox, volume, cavity dims, and published values
  per part. `window.__app.getState()` returns current slider values.
- **Screenshots** — capture a render for visual review:
  ```
  node ~/projects/cadabra/plugin/scripts/screenshot.mjs --html ./index.html --out shot.png [--view iso|front|top]
  ```
- **Verification** — confirm the app boots and the agent hook is intact:
  ```
  node ~/projects/cadabra/plugin/scripts/verify.mjs ./index.html
  ```
- **Base solid probe** — survives the slow kernel cold boot and checks the real saved design:
  ```
  CADABRA_PLUGIN=~/projects/cadabra/plugin CONFIG=designs/as_built.json node scripts/probe_base.mjs ./index.html
  ```
- **Fabrication exports** — `exports/` holds the as-built files. If the design changes, re-export
  and keep `exports/crystal_panels_dxf/` consistent: the runtime emits one `PB` DXF, the mirrored
  copy (`panel_PB_mirrored_x3.dxf`) is made by mirroring it, and `cutlist.txt` is hand-maintained.

## Custom runtime changes

`runtime.js`, `index.html`, and `theme.css` are **project-owned copies** — you
can edit them directly if the user needs something the standard framework does not
support: a custom UI control, a new export format, a bespoke rendering mode, extra
sidebar content, etc. Treat them as ordinary code files. The only invariant: keep
`window.__app` (especially `screenshot()`) intact — it is the agent's eyes on
the live model. After any runtime edit, re-run `verify.mjs` to confirm.

<!-- cadabra-runtime-version: 0.4.0 -->
