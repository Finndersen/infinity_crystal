<p align="center">
  <img src="docs/images/banner.svg" alt="Infinity Crystal — an infinity-mirror LED sculpture" width="100%">
</p>

<p align="center">
  <a href="https://youtu.be/5Ytt2aXNGn8"><img src="docs/images/pattern-strip.gif" alt="Six clips of the finished Infinity Crystal running different light patterns" width="100%"></a>
  <br>
  <a href="https://youtu.be/5Ytt2aXNGn8"><img src="https://img.shields.io/badge/▶_watch_the_full_video-YouTube-ff0000?style=flat-square&logo=youtube&logoColor=white" alt="Watch the full video on YouTube"></a>
</p>

<p align="center">
  <b>A 90 cm faceted crystal made of mirrored acrylic, lit from inside its seams by 798 addressable LEDs —<br>
  every streak of light bounces between the panels into an endless glowing tunnel.</b>
</p>

<p align="center">
  <a href="docs/BUILD.md"><img src="https://img.shields.io/badge/build_it-DIY_guide-ff4fd8?style=for-the-badge" alt="DIY build guide"></a>
  <a href="cad/"><img src="https://img.shields.io/badge/customise-parametric_CAD-a46bff?style=for-the-badge" alt="Parametric CAD"></a>
  <a href="pixelblaze/"><img src="https://img.shields.io/badge/light_it-32_patterns-5ef0ff?style=for-the-badge" alt="Pixelblaze patterns"></a>
</p>

---

<!-- TODO(finn): hero photo / video. Drop files in docs/images/photos/ and swap in, e.g.
<p align="center"><img src="docs/images/photos/hero.jpg" width="70%"></p>
For a video, drag an .mp4 into a GitHub issue/PR comment to get a user-attachments URL and paste it here on its own line. -->

## ✨ What is it?

The Infinity Crystal is a hexagonal crystal sculpture built from **ten flat acrylic panels** with a
reflective mirror film. Ultra-narrow COB LED strips run up the inside of the seams, and because every
panel is a mirror, each line of light is reflected again and again — so the crystal appears to
contain far more light, and far more depth, than it physically has.

It stands on a **3D-printed pedestal** that hides the controller and doubles as the assembly jig
that holds the panels in shape while they're glued. A **Pixelblaze** controller with a microphone
board drives a library of custom ambient and sound-reactive patterns choreographed to the
crystal's geometry, all controllable from a custom phone remote.

| | |
|---|---|
| **Size** | 90 cm tall, 38 cm wide at the girdle, on a 75 mm pedestal |
| **Shape** | 6-sided, diamond-faceted: 6 lower panels, 3 crown panels, 1 cap |
| **Panels** | 3 mm semi-reflective mirror acrylic (or clear acrylic + mirror film), laser cut from the included DXFs |
| **Base** | Single-piece FDM print (PETG/PLA), large-format bed |
| **Light** | 6 × ultra-narrow 2.7 mm COB WS2812B strips (160 LED/m, 5 V) — one 5 m reel, 798 LEDs |
| **Brains** | Pixelblaze V3 + Sensor Expansion Board (mic / 32-band FFT) |

## 🗺️ What's in this repo

- 📖 **Build guide** — [`docs/BUILD.md`](docs/BUILD.md). Start here: materials list, fabrication,
  LED wiring and step-by-step assembly.
- ✂️ **Ready-to-make files** — [`cad/exports/`](cad/exports/): laser-cut panel DXFs with a cut list,
  and the pedestal STL for 3D printing.
- 📐 **Parametric design tool** — [`cad/`](cad/): open [`index.html`](cad/index.html) in a browser
  to reshape the crystal and export new files. [`as_built.json`](cad/designs/as_built.json) is the
  exact design that was built.
- 🌈 **LED patterns** — [`pixelblaze/patterns/`](pixelblaze/patterns/): 19 ambient and 13
  sound-reactive Pixelblaze patterns.
- 📱 **Phone remote** — [`pixelblaze/remote.html`](pixelblaze/remote.html): a web remote hosted on
  the Pixelblaze, plus [deploy scripts](pixelblaze/scripts/).

## 🛠️ Build your own

The full guide lives in **[docs/BUILD.md](docs/BUILD.md)** — bill of materials, which files to
cut and print, the panel-mirroring gotcha, LED layout, wiring and step-by-step assembly.

The short version:

1. **Fabricate** — laser-cut the panels from [`cad/exports/crystal_panels_dxf/`](cad/exports/crystal_panels_dxf/) and print [`cad/exports/base.stl`](cad/exports/base.stl).
2. **Assemble the body** — tape the six lower panels along their inside edges, stand them up in the base, and seal the last seam with UV resin.
3. **Add light** — stick the six LED strips along the inside seams.
4. **Crown it** — build the three-panel top the same way, seat it on the body and resin the girdle seam.
5. **Program it** — load the patterns and remote onto a Pixelblaze (or use WLED / any controller).

## 📐 Customise it

<p align="center">
  <img src="docs/images/cad-viewer.png" alt="The parametric CAD viewer" width="85%">
</p>

The whole design is a parametric model built with [Cadabra](https://github.com/finndersen/cadabra),
in the self-contained [`cad/`](cad/) folder. Open `cad/index.html` in a browser — no install, no
server — and make it yours:

- 🎚️ **Reshape it with sliders** — height, girdle and base widths, top/bottom proportions, facet
  depth, 4, 6 or 8 sides, diamond or triangle faceting, and sheet thickness.
- 🏛️ **The base follows along** — the pedestal is rebuilt around whatever crystal you design, as a
  single watertight solid ready to print.
- 📦 **Export and build** — the **Export** tab produces fresh panel DXFs/SVGs for cutting and base
  STL/STEP files for printing, with live panel sizes, LED strip length and cost estimates.
- 🤖 **Go further with AI** — the model is plain JavaScript, so you can pair it with the Cadabra
  plugin for Claude Code to rework it completely: new shapes, mounting features, a different
  base — whatever you can describe.

See [cad/README.md](cad/README.md) for details.

## 🌈 Light it up

<!-- TODO(finn): GIF or short clip of a couple of patterns running. -->

The [`pixelblaze/`](pixelblaze/) folder contains **32 patterns** written specifically for this
crystal's geometry — they know where the six lower ribs end and the three crown ridges begin, so
effects can burst at the girdle, race to the apex, or rain down from the crown.

- 🌙 **Ambient** — Aurora Borealis, Lava Lamp, Hearthfire, Pocket Galaxy, Waterfall & Mist, Thunderstorm…
- 🔊 **Sound-reactive** — Crystal Railgun, Drop Stacker, Spectrum Spire, Disco Strobe, Crown Reactor…
- 📱 **Custom remote** — a phone-friendly web UI served straight from the Pixelblaze, with playlists,
  shuffle, a live LED preview and an **Auto-Vibe DJ** that listens to the room and picks patterns to match the music's energy.

See [pixelblaze/README.md](pixelblaze/README.md).

## 🙏 Credits

- Inspired by the beautiful infinity crystals from **Foxlight Labs** — check out their work at
  [foxlightlabs.com](https://foxlightlabs.com) and on Instagram [@foxlightlabs](https://www.instagram.com/foxlightlabs/).
- Parametric model and design tool built with [Cadabra](https://github.com/finndersen/cadabra).
- LED control by [Pixelblaze](https://electromage.com/pixelblaze) from ElectroMage.
- Deploy scripts use the [`pbz`](https://github.com/tarekrached/pbz) Pixelblaze CLI.

<!-- TODO(finn): choose a licence (e.g. CC BY-NC-SA 4.0 for the design files, MIT for the code) and add LICENSE. -->
