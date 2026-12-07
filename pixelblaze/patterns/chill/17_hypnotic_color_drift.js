/*
  17 - Hypnotic Color Drift (Domain-Warped Interference Caustics) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A deeply mesmerizing optical-illusion evolution of Hypnotic Color Drift:
  - Domain-warped 3-harmonic golden-ratio wave interference sculpts fluid caustic
    ribbons and velvety dark obsidian mirror valleys that never repeat stiffly
  - Slow breathing dilation waves radiate outward from the 75cm crown girdle
  - Rich dichroic color alchemy: primary caustic bands drift smoothly across the hue
    wheel while counter-phase troughs shimmer in split-complementary jewel tones
  - Delicate slow-gliding opalescent glints drift like stardust through the mirror depth.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.50
var depth = 0.65     // 0 = lush velvety ambient wash, 1 = deep hypnotic caustic valleys
var shimmer = 0.40   // slow-gliding opalescent pearl glints

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderDepth(v) { depth = clamp(v, 0, 1) }
export function sliderShimmer(v) { shimmer = clamp(v, 0, 1) }

var hueBase = random(1) // fresh random jewel family on every load
var p1 = random(1)
var p2 = random(1)
var p3 = random(1)
var warpT = random(64)
var portalT = random(1)

// 16 slow-gliding opalescent glints suspended inside the caustic field
var NUM_GLINTS = 16
var gPos = array(NUM_GLINTS)
var gVel = array(NUM_GLINTS)
var gPhase = array(NUM_GLINTS)
var gRate = array(NUM_GLINTS)
var glintV = array(pixelCount)

for (var i = 0; i < NUM_GLINTS; i++) {
  gPos[i] = random(1)
  gVel[i] = (random(1) - 0.5) * 0.04
  gPhase[i] = random(1)
  gRate[i] = 0.14 + random(0.22)
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  var spd = 0.18 + speed * 1.45

  // Meditative hue wheel drift (~55s per full cycle at default speed)
  hueBase = mod(hueBase + dt * 0.018 * spd, 1)

  // Irrational golden-ratio counter-flowing harmonic phases (never locks into a stiff loop!)
  p1 = mod(p1 + dt * 0.095 * spd, 1)
  p2 = mod(p2 - dt * 0.059 * spd, 1)
  p3 = mod(p3 + dt * 0.037 * spd, 1)
  warpT = mod(warpT + dt * 0.24 * spd, 256)
  portalT = mod(portalT + dt * 0.085 * spd, 1)

  // Update slow-gliding opalescent stardust glints
  for (var p = 0; p < pixelCount; p++) glintV[p] = 0
  if (shimmer > 0.02) {
    for (var i = 0; i < NUM_GLINTS; i++) {
      gPhase[i] += gRate[i] * spd * dt
      gPos[i] = mod(gPos[i] + gVel[i] * spd * dt + 1, 1)
      if (gPhase[i] >= 1) {
        gPhase[i] = 0
        gPos[i] = random(1)
        gVel[i] = (random(1) - 0.5) * 0.045
      }
      var gv = pow(sin(gPhase[i] * PI), 3.0) * shimmer * 0.90
      var idx = clamp(floor(gPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
      if (gv > glintV[idx]) glintV[idx] = gv
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // 1. Domain-warp space with smooth 3D Perlin curl so waves bend & breathe organically
  var warp = perlin(pct * 2.2 - warpT * 0.35, warpT * 0.55, 1.3, 17) * 0.18
  var wPct = pct + warp

  // 2. Three irrational-ratio counter-flowing harmonic waves (fluid interference caustics!)
  var w1 = wave(wPct * 1.618 - p1)
  var w2 = wave(wPct * 2.618 - p2 + 0.31)
  var w3 = wave(wPct * 4.236 - p3 + 0.67)

  // Constructive interference field + razor-smooth caustic ridge highlights
  var field = w1 * 0.48 + w2 * 0.34 + w3 * 0.18
  var caustic = pow(clamp(w1 * w2 * 1.35 + w2 * w3 * 0.45, 0, 1), 1.8)

  // 3. Hypnotic dilation wave radiating gently outward from the 75cm crown girdle
  var dCrown = abs(pct - CROWN)
  var portal = 0.68 + 0.32 * wave(dCrown * 2.4 - portalT)
  var crownHalo = exp(-dCrown * dCrown * 65.0) * (0.15 + 0.25 * wave(portalT + 0.25))

  // Depth sculpts the contrast between glowing caustic ribbons and velvety obsidian valleys
  var floorV = mix(0.32, 0.015, depth)
  var sculpted = pow(clamp(field, 0, 1), mix(1.0, 2.6, depth))
  var baseV = (floorV + (1.0 - floorV) * sculpted) * portal
  var v = clamp(baseV * 0.78 + caustic * 0.55 + crownHalo, 0, 1)

  // 4. Dichroic color alchemy:
  //    Primary caustic ribbons glide smoothly across analogous jewel hues, while
  //    counter-phase pockets & deep folds shift toward a rich split-complementary accent (+0.34)
  var accentMix = clamp((1.0 - w1) * w2 * 1.15, 0, 1)
  var hue = mod(hueBase + pct * 0.16 + warp * 0.28 + accentMix * 0.34 + (w3 - 0.5) * 0.08, 1)

  // Opalescent pearl lift where caustic crests peak + gliding stardust glints
  var gv = glintV[index]
  var sat = clamp(0.95 - caustic * 0.42 - gv * 0.85, 0.10, 0.98)
  var outV = clamp(v + gv * 0.60, 0, 1)

  if (outV < 0.005) {
    hsv(0, 0, 0)
    return
  }

  hsv(hue, sat, pow(outV, 1.6))
}
