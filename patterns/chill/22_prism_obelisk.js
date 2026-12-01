/*
  22 - Prism Obelisk [Chill / Geometry-Aware Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Sculptural chill ambient pattern celebrating the crystal's 60cm / 106cm split:
  - LOWER 6-RIB PILLAR (0.00 -> 0.566): Deep, velvety dark-glass currents gliding
    slowly upward toward the girdle in rich jewel tones.
  - GIRDLE RING (~0.566): Soft breathing halo where the two halves meet.
  - UPPER 3-RIB DIAMOND CROWN (0.566 -> 1.00): Brighter, contrasting iridescent
    crown with gentle champagne/diamond shimmer focused toward the apex tip.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring

var CROWN = 60 / 106

var speed = 0.55
var crownGlow = 0.75
var palette = 0.0 // 0 = Deep Indigo / Champagne Gold Crown, 0.5 = Deep Jade / Rose Crown, 1 = Velvet Violet / Ice-Cyan Crown
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = 0.15 + v * 1.25 }
export function sliderCrownGlow(v) { crownGlow = v }
export function sliderPalette(v) { palette = v }
export function toggleAutoPalette(v) { autoPalette = v }

var flowT = 0
var crownT = 0
var breathT = 0

// Gentle sparkling glints exclusively inside the 3-rib diamond crown
var NUM_GLINTS = 10
var gPos = array(NUM_GLINTS)
var gPhase = array(NUM_GLINTS)
var gRate = array(NUM_GLINTS)
var glintV = array(pixelCount)

for (var i = 0; i < NUM_GLINTS; i++) {
  gPos[i] = CROWN + random(1.0 - CROWN)
  gPhase[i] = random(1)
  gRate[i] = 0.22 + random(0.45)
}

function activePal() {
  return autoPalette ? wave(paletteDrift + palette * 0.5) : palette
}

function pillarHue() {
  var pal = activePal()
  if (pal < 0.5) return mix(0.68, 0.46, pal * 2)      // Deep Indigo -> Deep Jade
  return mix(0.46, 0.77, (pal - 0.5) * 2)             // Deep Jade -> Velvet Violet
}

function crownHue() {
  var pal = activePal()
  if (pal < 0.5) return mod(mix(0.11, 0.90, pal * 2), 1) // Champagne Gold -> Soft Rose/Magenta
  return mod(mix(0.90, 0.53, (pal - 0.5) * 2), 1)        // Soft Rose -> Diamond Cyan
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.012, 1)
  flowT = mod(flowT + dt * 0.24 * speed, 1)
  crownT = mod(crownT + dt * 0.16 * speed, 1)
  breathT = mod(breathT + dt * 0.12 * speed, 1)

  for (var p = 0; p < pixelCount; p++) glintV[p] = 0
  for (var i = 0; i < NUM_GLINTS; i++) {
    gPhase[i] += gRate[i] * speed * dt
    if (gPhase[i] >= 1) {
      gPhase[i] = 0
      gPos[i] = CROWN + random(1.0 - CROWN)
    }
    var gv = pow(sin(gPhase[i] * PI), 2.8) * (0.4 + crownGlow * 0.6)
    var idx = clamp(floor(gPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
    if (gv > glintV[idx]) glintV[idx] = gv
  }
}

export function render(index) {
  var pct = index / pixelCount
  var pH = pillarHue()
  var cH = crownHue()

  // Soft breathing halo right at the girdle seam (0.566)
  var gDist = abs(pct - CROWN)
  var breath = 0.5 + 0.5 * wave(breathT)
  var girdleV = (gDist < 0.045) ? pow(1 - gDist / 0.045, 2.0) * (0.2 + breath * 0.45) : 0

  if (pct < CROWN) {
    // --- LOWER 6-RIB PILLAR: Calm, velvety, deep-contrast rising silk ---
    var localP = pct / CROWN
    var w1 = pow(wave(localP * 2.2 - flowT), 2.2)
    var w2 = pow(wave(localP * 3.8 - flowT * 1.4 + 0.4), 2.8) * 0.45
    var v = clamp(0.05 + (w1 + w2) * mix(0.62, 0.44, crownGlow), 0, 1)

    if (girdleV > v) {
      hsv(mix(pH, cH, 0.5), 0.55, pow(girdleV, 1.45))
      return
    }
    hsv(mod(pH + localP * 0.06, 1), 0.94, pow(v, 1.65))
  } else {
    // --- UPPER 3-RIB DIAMOND CROWN: Brighter, contrasting luminous jewel ---
    var crownP = (pct - CROWN) / (1 - CROWN)
    var aura = 0.45 + 0.55 * wave(crownP * 1.6 - crownT)
    var tipBloom = pow(crownP, 2.0) * 0.35 * breath
    var baseV = clamp((0.28 + aura * 0.52 + tipBloom) * (0.55 + crownGlow * 0.55), 0, 1)

    var gv = glintV[index]
    var outV = clamp(max(baseV, gv) + girdleV * 0.4, 0, 1)
    // Bright opalescent crown with crisp white-pearl glints
    var sat = clamp(0.72 - gv * 0.68 - tipBloom * 0.4, 0.05, 1)
    hsv(mod(cH + crownP * 0.04, 1), sat, pow(outV, 1.4))
  }
}
