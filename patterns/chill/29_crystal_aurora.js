/*
  29 - Crystal - Aurora Borealis (Northern Lights) [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Silky Arctic northern lights drifting over pitch-black polar night glass:
  - Luminous emerald, arctic teal, and high-altitude violet aurora curtains ripple
    gracefully through the upper body and top 31cm diamond crown (75..106cm)
  - Occasional shimmering solar-wind rays cascade down from the apex before fading
  - Deep obsidian night sky near the base keeps mirror reflections vast and ethereal!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.45
var altitude = 0.45      // how low the aurora curtains dip into the crystal
var solarRays = 0.6      // frequency/brightness of shimmering vertical solar rays
var autoPalette = 0      // OFF by default for authentic emerald/teal/violet aurora; ON to drift
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = v }
export function sliderAltitude(v) { altitude = v }
export function sliderSolarRays(v) { solarRays = v }
export function toggleAutoPalette(v) { autoPalette = v }

var t1 = random(64)
var t2 = random(64)
var rayT = random(64)

// Subtle arctic star pinpoints gleaming through the dark night sky
var NUM_STARS = 10
var stIdx = array(NUM_STARS)
var stPhase = array(NUM_STARS)
var stRate = array(NUM_STARS)
var starV = array(pixelCount)
for (var i = 0; i < NUM_STARS; i++) {
  stIdx[i] = floor(random(pixelCount))
  stPhase[i] = random(1)
  stRate[i] = 0.15 + random(0.25)
}
for (var p = 0; p < pixelCount; p++) starV[p] = 0

// Shimmering solar-wind curtains cascading gently downward from the apex
var rayPos = 0.85
var rayLife = 0
var rayTimer = 2.0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  var spd = 0.3 + speed * 1.35
  t1 = mod(t1 + dt * 0.22 * spd, 256)
  t2 = mod(t2 + dt * 0.14 * spd, 256)
  rayT = mod(rayT + dt * 0.85 * spd, 256)

  // Gentle arctic night stars
  for (var p = 0; p < pixelCount; p++) starV[p] = 0
  for (var i = 0; i < NUM_STARS; i++) {
    stPhase[i] += stRate[i] * dt
    if (stPhase[i] >= 1.0) {
      stPhase[i] = 0
      stIdx[i] = floor(random(pixelCount))
    }
    var sv = pow(sin(stPhase[i] * PI), 3.0) * 0.32
    var idx = clamp(stIdx[i], 0, pixelCount - 1)
    if (sv > starV[idx]) starV[idx] = sv
  }

  // Periodic shimmering solar-wind ray gliding down from the diamond crown
  if (rayLife > 0) {
    rayPos -= dt * (0.14 + speed * 0.18)
    rayLife = max(0, rayLife - dt * 0.42)
  } else if (solarRays > 0.05) {
    rayTimer -= dt
    if (rayTimer <= 0) {
      rayPos = CROWN + 0.08 + random(0.2)
      rayLife = 0.75 + random(0.25)
      rayTimer = mix(9.0, 2.2, solarRays) * (0.6 + random(0.8))
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  // Smooth altitude window: aurora hangs highest & richest in upper body + top 31cm crown
  var baseFloor = mix(0.42, 0.08, altitude)
  var altMask = clamp((pct - baseFloor) / max(0.95 - baseFloor, 0.1), 0, 1)
  var altEnv = pow(sin(altMask * PI * 0.88), 1.35)

  // Dual silky billowing aurora curtains
  var c1 = 0.5 + 0.5 * perlin(pct * 2.6 - t1 * 0.35, t1 * 0.65, 1.1, 17)
  var c2 = 0.5 + 0.5 * perlin(pct * 5.2 + t2 * 0.5, t2 * 0.9, 3.3, 41)
  var shimmer = 0.72 + 0.28 * wave(pct * 9.0 - rayT * 0.6)
  var curtainV = pow(c1 * 0.65 + c2 * 0.35, 1.85) * altEnv * shimmer

  // Shimmering solar-wind ray overlay
  var rv = 0
  if (rayLife > 0.02) {
    var dR = abs(pct - rayPos)
    if (dR < 0.14) {
      rv = pow(1.0 - dR / 0.14, 2.0) * rayLife * solarRays * 0.85
    }
  }

  var sv = starV[index]
  var outV = clamp(max(curtainV + rv * 0.75, sv), 0, 1)
  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  if (sv > curtainV + rv * 0.75) {
    hsv(0.58, 0.18, pow(sv, 1.5))
    return
  }

  // Authentic northern lights altitude spectrum:
  // Lower curtain = vivid emerald green (0.36) -> mid = arctic teal/cyan (0.49) -> top 31cm crown = royal violet/magenta (0.78)!
  var crownBlend = (pct >= CROWN) ? ((pct - CROWN) / (1.0 - CROWN)) : 0
  var auroraH = mix(0.36, 0.50, clamp(c2 * 0.65 + altMask * 0.35, 0, 1))
  if (crownBlend > 0.05) {
    auroraH = mix(auroraH, 0.79, pow(crownBlend, 1.2) * (0.45 + c1 * 0.55))
  }
  auroraH = mod(auroraH + shift, 1)

  var outS = clamp(0.95 - pow(rv, 1.8) * 0.45 - pow(outV, 3.0) * 0.22, 0.32, 0.98)
  hsv(auroraH, outS, pow(outV, 1.5))
}
