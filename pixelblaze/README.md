# Infinity Crystal — Pixelblaze Patterns & Remote

<!-- TODO(finn): screenshot of remote.html on a phone, and/or a GIF of patterns running. -->

Thirty-eight LED patterns and a custom phone remote for a
[Pixelblaze V3](https://electromage.com/pixelblaze) + Sensor Expansion Board, written specifically
for the Infinity Crystal's geometry.

## Crystal geometry

Six strips are wired in parallel on one data line, so the Pixelblaze runs in plain **1D mode** with
`pixelCount = 170` (one long strip) and every pattern only has to think about *height*:

| Position `index / pixelCount` | Height on strip | LEDs | What's lit |
|---|---|---|---|
| `0.000 → 0.566` | 0 – 60 cm | 0 – 95 | All **6 lower ribs** |
| `0.566 → 0.708` | 60 – 75 cm | 96 – 119 | Top of the **3 long ribs**, up to the high girdle points |
| `0.708 → 1.000` | 75 – 106 cm | 120 – 169 | The **3 crown ridges** converging on the apex |

Patterns define `var CROWN = 75 / 106` and use it to choreograph effects around the crown: bursts at
the girdle, lightning in the crown, sparks shattering at the apex.

## Patterns

### 🌙 Ambient — [`patterns/chill/`](patterns/chill/)

| Pattern | Vibe |
|---|---|
| **Diamond Quartz** | Frosted white and ice-lilac glints drifting up like champagne bubbles in smoked quartz |
| **Bioluminescent Swarm** | Glowing deep-sea pods gliding up and down, blooming aqua where they cross |
| **Molten Opal** | Warm amber → coral → magenta heat ripples rising into a glowing opal crown |
| **Pocket Galaxy** | A breathing starfield with shooting stars streaking down from the apex |
| **Prism Sparks** | Sparks launched from the pedestal, slowing under friction as they climb |
| **Hypnotic Color Drift** | Slow harmonious colour families with counter-moving breathing waves |
| **Crystal Fireworks** | Gold rockets climb the ribs and burst in the crown |
| **Hearthfire** | A soothing fireplace: glowing coals and flickering Perlin flames |
| **Prism Obelisk** | Energy pulses slam into the girdle and ignite the crown |
| **Prism Ricochet** | Neon beams with comet tails bouncing between base and apex |
| **Thunderstorm** | Brooding crown storm clouds, sheet lightning and varying rain |
| **Prism Ascension** | A four-act show: a white orb rises and explodes into a rainbow crown |
| **Lava Lamp** | Metaball wax globs warming at the base and floating lazily upward |
| **Sandstorm** | Rolling terracotta dust gusts and swirling silica sparkle |
| **Aurora Borealis** | Emerald, teal and violet curtains over polar-night glass |
| **Volcanic Eruption** | Simmering magma, then eruptions of lava bombs and embers |
| **Waterfall & Mist** | A glacial stream spilling over the girdle into rising mist |
| **Abyssal Tide** | Moonlit surface waves above deep bioluminescence |
| **Forest Fireflies** | Mossy ground mist, a twilight canopy and blinking fireflies |
| **Bioluminescent Jellyfish** | Pulsing crown bell with cascading bioluminescent tentacle ripples and cilia sparkles |
| **Ascending Rings** | Luminous rings rising up the ribs, refracting at the 75 cm girdle and echoing down from the apex |
| **Rainbow Ants** | Twitching neon-rainbow ants scurrying along the ribs with crossing sparks and periodic marching columns |
| **Wave Pendulum** | Nine liquid-gold and sapphire orbs swinging at staggered harmonic frequencies from unison through polyrhythm |
| **Orbital Resonance** | Six Keplerian harmonic planets with silky braided trails orbiting a breathing singularity with syzygy rings |

### 🔊 Sound-reactive & Party — [`patterns/party/`](patterns/party/)

Require the Sensor Expansion Board (except *Jake's Rainbow Chaos*). Beat detection is self-normalising — bass, treble and spectral
flux are measured against their own rolling baselines — so they respond at any volume, even with the
microphone enclosed in the base. Each falls back to a demo animation when no Sensor Board is present.

| Pattern | Vibe |
|---|---|
| **Quartz Supernova** | Twinkling quartz in breakdowns; kicks launch shockwaves to the apex |
| **Crystal Railgun** | Bass-fired bolts up the lower "barrel", shattering at the apex |
| **Bass-Fed Swarm** | Calm cobalt dashes that stretch into blazing ribbons as the music swells |
| **Drop Stacker** | Beats and melodies drop distinct rainbow Tetris blocks that stack up and shatter when full |
| **Frequency Fountain** | Bass orbs, mid streaks and treble Tesla arcs in the crown |
| **Kinetic Sparks** | Kick-launched volleys of sparks |
| **Spectrum Spire** | A 32-band equaliser mapped up the crystal |
| **Ambient Bursts** | Chill background pods that bloom with bursts on the beat |
| **Spectral Ripples** | Bass, mid and treble ripples spanning the full height |
| **Chaos Dust** | High-energy firework dust |
| **Crown Reactor** | Bass pistons in the lower pillar, overcharging the crown |
| **Disco Strobe** | Beat-synced zone strobes and a mirrorball sparkle |
| **Symphony Odyssey** | Pure music-locked dark void with beat flashes, 12 pitch-mapped melody bands, girdle snare ring and crown hi-hat sparkles |
| **Jake's Rainbow Chaos** | Six-mode high-energy blackout chaos: strobes, hyper-whip sweeps, ricocheting rainbow slices, slams and sudden drops |

Every pattern exposes sliders (speed, palette, sensitivity…) and most have an **Auto Palette**
toggle that slowly cycles colours and starts each load on a random palette.

## Remote control (`remote.html`)

A single-page web remote hosted directly on the Pixelblaze — open
`http://<pixelblaze-ip>/remote.html` on your phone:

- **Now playing** with a live preview of the LED strip and crown marker
- Brightness, next, play/pause cycling and off
- **Playlists** — built-in Chill, Party, Nature and Cozy playlists plus your own, with shuffle
- **★ Favorites** — star the current pattern from Now Playing to add it to a Favorites playlist
- **Pattern library** filtered by ambient / sound-reactive, with each pattern's sliders and toggles
  (changes are saved on the device)
- **Auto-Vibe DJ** — listens to the room through the Sensor Board, scores the music's energy
  (beat density, spectral flux, treble brightness, level) and switches between four energy tiers
  of patterns, with adjustable cooldown and sensitivity

> [!NOTE]
> The remote's built-in playlists and Auto-Vibe energy tiers currently reference patterns by the
> IDs they were given on the original device. When you upload the patterns to your own Pixelblaze
> they get new IDs, so the library and your own playlists work, but the built-in playlists and
> Auto-Vibe tiers will be empty until those IDs are updated in `SEED_PATTERNS` / `DEFAULT_PLAYLISTS`.

## Installing

### Option A — Pixelblaze web editor (no setup)

1. Open your Pixelblaze's IP in a browser (or find it via `http://discover.electromage.com`).
2. **Edit → New pattern**, paste a `.js` file from `patterns/`, and **Save**. Name chill patterns
   `Crystal - <Name>` and sound patterns `Crystal Sound - <Name>` so the remote categorises them.

### Option B — Command line

Requires Node 22+ and the [`pbz`](https://github.com/tarekrached/pbz) CLI:

```bash
npm install -g github:tarekrached/pbz
```

Set your Pixelblaze's IP in [`pb.config.json`](pb.config.json), then:

```bash
bash scripts/push_patterns.sh   # upload every pattern with the right names
node scripts/push_remote.mjs    # upload remote.html to the Pixelblaze
```

`scripts/playlist.sh <chill|party|all>` loads a playlist via `pbz`, but like the remote's built-in
playlists it lists the original device's pattern IDs.

## Writing your own patterns

[`AGENTS.md`](AGENTS.md) documents the conventions the patterns follow — geometry constants, the
Pixelblaze language's fixed-point limits, the sound-detection approach, and the aesthetic rules
that work best in a mirrored sculpture (dark space, curated palettes, white-hot highlights,
gamma-shaped falloff).
