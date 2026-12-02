/*
  17 - Hypnotic Color Drift [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A deeply relaxing, hypnotic evolution of "slow color shift":
  - Smoothly glides through harmonious analogous color families from base to apex
  - Dual golden-ratio breathing waves gently undulate in opposite directions,
    sculpting velvety light and shadow inside the mirror chamber
  - Soft opalescent pearl highlights bloom where waves cross, with optional
    whisper-quiet drifting shimmer glints.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.65
var depth = 0.55     // 0 = lush velvety ambient room wash, 1 = deep hypnotic mirror valleys
var shimmer = 0.35   // optional subtle pearlescent sparkle glints

export function sliderSpeed(v) { speed = 0.2 + v * 1.6 }
export function sliderDepth(v) { depth = v }
export function sliderShimmer(v) { shimmer = v }

var hueBase = random(1) // starts on a fresh random color family each load
var wPhase1 = 0
var wPhase2 = 0
var breathPhase = 0

// Subtle slow-breathing pearl glints
var NUM_GLINTS = 12
var gIdx = array(NUM_GLINTS)
var gPhase = array(NUM_GLINTS)
var gRate = array(NUM_GLINTS)
var glintV = array(pixelCount)

for (var i = 0; i < NUM_GLINTS; i++) {
  gIdx[i] = floor(random(pixelCount))
  gPhase[i] = random(1)
  gRate[i] = 0.12 + random(0.18)
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)

  // Slow meditative hue wheel drift (~45s full cycle at default speed)
  hueBase = mod(hueBase + dt * 0.022 * speed, 1)

  // Golden-ratio opposing wave phases so the pattern feels organic & never repeats stiffly
  wPhase1 = mod(wPhase1 + dt * 0.11 * speed, 1)
  wPhase2 = mod(wPhase2 - dt * 0.068 * speed, 1)
  breathPhase = mod(breathPhase + dt * 0.08 * speed, 1)

  // Update whisper-soft opalescent glints
  for (var p = 0; p < pixelCount; p++) glintV[p] = 0
  if (shimmer > 0.02) {
    for (var i = 0; i < NUM_GLINTS; i++) {
      gPhase[i] += gRate[i] * speed * dt
      if (gPhase[i] >= 1) {
        gPhase[i] = 0
        gIdx[i] = floor(random(pixelCount))
      }
      var gv = pow(sin(gPhase[i] * PI), 3.0) * shimmer * 0.85
      var idx = clamp(gIdx[i], 0, pixelCount - 1)
      if (gv > glintV[idx]) glintV[idx] = gv
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Two gentle opposing velvet waves
  var w1 = wave(pct * 1.4 - wPhase1)
  var w2 = wave(pct * 2.1 - wPhase2 + 0.25)
  var blend = w1 * 0.6 + w2 * 0.4

  // Subtle breathing swell centered around the girdle / crown transition
  var breath = 0.85 + 0.15 * wave(breathPhase - abs(pct - CROWN) * 0.8)

  // Depth controls how sculpted the shadows between waves are
  var floorV = mix(0.45, 0.04, depth)
  var waveV = pow(blend, mix(1.0, 2.8, depth))
  var v = clamp((floorV + (1 - floorV) * waveV) * breath, 0, 1)

  // Harmonious analogous hue spread (~60 deg across the crystal height + gentle wave shift)
  var hue = mod(hueBase + pct * 0.17 + (w1 - w2) * 0.06, 1)

  // Soft opalescent pearl lift where both waves crest together
  var crest = pow(w1 * w2, 2.0)
  var gv = glintV[index]
  var sat = clamp(0.92 - crest * 0.35 - gv * 0.85, 0.08, 1)
  var outV = clamp(v + gv * 0.55, 0, 1)

  hsv(hue, sat, pow(outV, 1.55))
}
