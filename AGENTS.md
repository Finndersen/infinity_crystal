# Agent & Pattern Development Guide — Infinity Crystal

## 1. Pixelblaze Deployment Rule (MANDATORY)
- **Do NOT push updates to the Pixelblaze LED controller** (`pbz save`, `pbz run`, `pbz set`, `pbz playlist set`, `scripts/push_patterns.sh`, `scripts/push_remote.mjs`, `scripts/playlist.sh`, etc.) **until the user explicitly confirms** they want to deploy.
- Make all edits to `patterns/`, `remote.html`, and scripts **locally first**, summarize what is queued, and wait for user confirmation. The user frequently batches multiple follow-up tweaks before pushing to hardware.
- When pushing multiple patterns via `pbz save`, include `sleep 1` between calls so the ESP32 WebSocket server stays responsive.
- **Preview thumbnails:** `pbz save` captures ~2 seconds of live LED output as each pattern's waterfall JPEG preview. When saving sound-reactive patterns that go dark in silence, remind/coordinate with the user so music is playing if fresh animated thumbnails are desired.

---

## 2. Hardware & Exact Crystal Geometry
- **Controller:** Pixelblaze V3 (`192.168.1.106`, `v3.51`) + Sensor Expansion Board (`SB 1.0`).
- **LED strips:** 6 strips of **2.7 mm 160 LED/m COB** (`colorOrder = GRB`) wired **in parallel** on a single data line (index `0` at pedestal base → up), run in **1D mode** with `pixelCount = 170`:
  - `3 × 60 cm` lower vertical strips (~96 LEDs)
  - `3 × 106 cm` full-height strips (~170 LEDs) meeting at the apex
- **Exact 3 physical zones:**
  - `0–60 cm` (`0.000–0.566`, LEDs `0–95`): all 6 lower vertical ribs.
  - `60–75 cm` (`0.566–0.708`, LEDs `96–119`): upper lower-body section of the 3 long ribs.
  - `75–106 cm` (`0.708–1.000`, **last 31 cm ≈ 50 LEDs**, indices `120–169`): the **top diamond crown** where the 3 long ridges angle inward to the apex.
- **Standard constant:** Always define:
  ```js
  var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
  ```
  Use `CROWN` for geometry-aware effects (crown bursts, muzzle-ring flashes, overcharge zones, apex glints, separate lower-body vs. crown choreography).

---

## 3. Optical & Aesthetic Guidelines (Two-Way Mirror Sculpture)
- **Dark space & high contrast are essential:** Two-way mirror facets multiply light recursively. Full-strip flat washes look muddy; crisp moving elements separated by deep obsidian dark space (`hsv(0, 0, 0)`) look dramatically sharper and deeper.
- **Curated color palettes:** Favor 2–3 harmonious colors (e.g. molten gold + hot magenta, electric cyan + ultraviolet, emerald + sapphire) over raw rainbow gradients.
- **White-hot specular crests:** Desaturate (`s → 0.04–0.15`) only at the brightest peak/core of sparks, lasers, and wave crests so highlights gleam like refracted crystal facets.
- **Gamma-shaped brightness:** Apply `pow(v, 1.45)`–`pow(v, 1.75)` to final value `v` so trails and shadows taper cleanly into dark glass.

---

## 4. Pixelblaze Expression Language Constraints
Pixelblaze runs an ES6 subset on **16.16 fixed-point math** (`±32767.9999`):
- Use **`var` ONLY** — no `let`, `const`, `Math.*`, `switch`, object literals, classes, or closures.
- Math helpers are global (`sin`, `cos`, `abs`, `pow`, `sqrt`, `min`, `max`, `clamp`, `mix`, `wave`, `triangle`, `perlin`, `mod`, `floor`, `ceil`, `random`, `time`).
- `perlin(x, y, z, seed)` takes **4 arguments**.
- Wrap phase/time accumulators with `mod(..., 1)` or `mod(..., 256)` to avoid 16.16 fixed-point overflow.
- Never divide tiny Sensor Board FFT sums down to near-zero before thresholding; sum raw bins to preserve 16.16 precision.

---

## 5. Sound-Reactive & Auto-Vibe Conventions
- **Sensor Board mic placement:** The Sensor Board lives inside the enclosed 3D-printed pedestal, where `energyAverage` is ~15–30× larger than individual `frequencyData[b]` bins and high frequencies roll off naturally.
- **Never couple per-band FFT triggers to `energyAverage` AGC gain** (when music gets louder, AGC drops gain and starves `frequencyData[b]` triggers).
- **Use scale-free self-normalizing detection:**
  - Sum raw bins per band (e.g. bass `0..4`, mids `5..15`, treble `16..31`) after subtracting `NOISE_FLOOR` (`~0.00025`).
  - Trigger on ratio over rolling band baseline: `bandSum / max(bandAvg, minFloor) > ratioThresh`.
  - Gate on silence (`hasAudio`) so quiet rooms stay cleanly dark instead of chasing mic noise.
- **Use multiple musical features, not just volume/bass:**
  - **Bass kicks** (`bins 0..4` ratio): heavy launches, impacts, lower-body pulses.
  - **Spectral flux** (normalized positive frame-to-frame change across all 32 bins: `posFlux / totalSpec`): captures snares, synths, melodies, and musical dynamism independently of volume.
  - **Treble / hi-hats** (`bins 16..31` ratio): crisp diamond sparkles, crown tracers, apex glints.
- **Auto-Vibe compatibility (ALL patterns):** Every custom pattern — **including Chill patterns** — MUST export:
  ```js
  export var energyAverage = 0
  export var frequencyData = array(32)
  ```
  so `remote.html`'s Auto-Vibe DJ can monitor live 32-band musical energy (beat density + spectral flux + treble brightness + room level) even while a Chill pattern is playing.
- Include a `light == -1` fallback demo oscillator in sound patterns so they still animate if previewed without a Sensor Board.

---

## 6. Configurable Controls & Palette Diversity
- **Controls persist on-device:** Pixelblaze saves `slider*` and `toggle*` values per pattern in flash (`.c` files), and `remote.html` sends `{ setControls, save: true }` on change.
- **Expose meaningful controls** (`sliderSpeed`, `sliderSensitivity`, `sliderBurstSize`, `sliderDecay`, etc.) with clean, intuitive defaults so the pattern looks great out of the box and is easy to tune live.
- **Auto-cycling palettes & randomized start:**
  - Patterns with palettes or hue controls should include `toggleAutoPalette(v)` (default `autoPalette = 1`, except intentionally warm/fixed moods like Hearthfire where `autoPalette = 0`) and initialize `var paletteDrift = random(1)` (or `floor(random(N))`) so every load starts with fresh color diversity and gently cycles over time.

---

## 7. Custom Web Remote (`remote.html`) Conventions
- Hosted directly on the Pixelblaze at `http://192.168.1.106/remote.html` via `node scripts/push_remote.mjs` (`POST /edit`).
- Always validate slider floats from `activeProgram.controls` (`Number.isFinite(raw) && raw >= 0 && raw <= 1 ? raw : 0.5`) because untouched Pixelblaze controls can return garbage float32 values.
- Use `ctx.imageSmoothingEnabled = false` when drawing 1px rows from Pixelblaze's 150-row waterfall preview JPEGs.
- Automatically prune nonexistent/deleted pattern IDs from `localStorage` playlists once `listPrograms` arrives.
- Keep the live strip crown marker & label aligned at `75 / 106` (`70.75%`).
