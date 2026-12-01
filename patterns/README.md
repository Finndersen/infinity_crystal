# Infinity Crystal — Custom Pixelblaze Patterns

Custom pattern collection tuned for **Pixelblaze V3 + Sensor Expansion Board** driving **6 parallel strips** of **2.7 mm 160 LED/m COB strip** in **1D mode**:
- **3 × 60 cm** lower strips (`pct = 0.00 → 0.566`) — 6-way hexagonal body symmetry
- **3 × 106 cm** full-height strips (`pct = 0.566 → 1.00`) — 3-way diamond crown converging to the apex tip

---

## Chill / Ambient (`patterns/chill/`)

| Pattern | File | Sliders | Vibe |
|---|---|---|---|
| **Diamond Quartz** | `01_diamond_quartz.js` | Speed, Density, Tint | Frosted white & soft lilac champagne sparkles drifting up through smoked quartz |
| **Bioluminescent Swarm** | `02_bioluminescent_swarm.js` | Speed, Pod Length, Palette | Independent glowing cobalt/violet capsules gliding up & down, flaring aqua when they cross |
| **Molten Opal** | `03_molten_opal.js` | Speed, Contrast, Palette | Warm ambient sunset room-wash (gold → coral → hot magenta crown) with slow Perlin heat ripples |
| **Dichroic Drift** | `04_dichroic_drift.js` | Speed, Width, Hue Shift | Counter-drifting magenta & cyan silk ribbons with white-hot specular refraction where they collide |
| **Pocket Galaxy** | `05_pocket_galaxy.js` | Star Density, Meteor Rate, Nebula Glow | Deep obsidian starfield with periodic shooting stars streaking down from the apex |

## Party / Sound-Reactive (`patterns/party/`)

All 6 party patterns include a **PI-Controller Automatic Gain Control (AGC)** so they adapt cleanly from bedroom volume to party speakers, plus a graceful fallback animation if the Sensor Board isn't receiving audio.

| Pattern | File | Sliders | Vibe |
|---|---|---|---|
| **Dichroic Laser Cathedral** | `06_sound_dichroic_cathedral.js` | Sensitivity, Segment Density, Hue Shift | Neon magenta & cyan laser columns surging on bass with white-hot beat cores & treble crown shimmer |
| **Quartz Breakdown → Supernova** | `07_sound_quartz_supernova.js` | Sensitivity, Wave Speed, Idle Glow | Quiet twinkling Diamond Quartz between beats; kick drums launch ascending shockwaves that pinch at the apex |
| **Crystal Railgun** | `08_sound_crystal_railgun.js` | Sensitivity, Bolt Speed, Trail Decay | Turbo sound-triggered laser bolts shooting up from the base and shattering at the apex into falling sparks |
| **Bass-Fed Swarm** | `09_sound_bass_swarm.js` | Sensitivity, Base Speed, Contrast | Moody dark-cobalt pods when quiet → stretching into blazing magenta & white-cyan climax ribbons on drops |
| **Drop Stacker** | `10_sound_drop_stacker.js` | Sensitivity, Block Size, Drop Speed | Beats drop glowing blocks from the apex to stack up from the base; big drops or a full stack shatter into sparks |
| **Frequency Fountain** | `11_sound_frequency_fountain.js` | Sensitivity, Speed, Crown Lightning | Bass fires magenta/gold orbs in the 6-rib body, mids shoot cyan streaks, treble crackles as white Tesla arcs in the 3-rib crown |

---

## Loading onto Pixelblaze

### Option A: `pbz` CLI (Recommended — deploy straight from terminal)
Requires Node 22+ (you have Node 24 installed).
```bash
# Install pbz from GitHub (or run directly with npx)
npm install -g github:tarekrached/pbz

# Check available commands & discover your Pixelblaze on Wi-Fi
pbz --help
```

### Option B: Pixelblaze Web IDE (Zero setup)
1. Open your Pixelblaze’s local IP in a browser (or find it at `http://discover.electromage.com`).
2. Go to **Edit** → **New Pattern**, paste any `.js` file from `patterns/chill/` or `patterns/party/`, watch it run live on the crystal, and click **Save**.
