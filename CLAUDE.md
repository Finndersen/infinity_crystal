# Infinity Crystal sculpture + base — Cadabra project

This is a **Cadabra** parametric CAD project. The user opens `index.html` in a
browser (no server needed) and interacts with sliders; you interact with the
project by editing files and using the agent hook and scripts below.

- `model.js` — the parametric geometry. **The file you edit in the common case.**
- `PROJECT.md` — the living design document. Read it first every session.
- `runtime.js`, `index.html`, `theme.css`, `kernel.js` — the Cadabra engine
  (project-owned copies — see "Custom runtime changes" below).

## Every session: start here

1. Read `PROJECT.md` — design intent, constraints, decisions, open questions.
2. Read `AGENTS.md` — Pixelblaze deployment rules (do not push until user confirms) and LED pattern / remote UI development conventions.
3. Read `model.js` — understand the current geometry and parameters.
4. Check the runtime version:
   ```
   node /Users/finn.andersen/projects/cadabra/plugin/scripts/upgrade_runtime.mjs --dir . --check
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
  node /Users/finn.andersen/projects/cadabra/plugin/scripts/screenshot.mjs --html ./index.html --out shot.png [--view iso|front|top]
  ```
- **Verification** — confirm the app boots and the agent hook is intact:
  ```
  node /Users/finn.andersen/projects/cadabra/plugin/scripts/verify.mjs ./index.html
  ```

## Custom runtime changes

`runtime.js`, `index.html`, and `theme.css` are **project-owned copies** — you
can edit them directly if the user needs something the standard framework does not
support: a custom UI control, a new export format, a bespoke rendering mode, extra
sidebar content, etc. Treat them as ordinary code files. The only invariant: keep
`window.__app` (especially `screenshot()`) intact — it is the agent's eyes on
the live model. After any runtime edit, re-run `verify.mjs` to confirm.

<!-- cadabra-runtime-version: 0.4.0 -->
