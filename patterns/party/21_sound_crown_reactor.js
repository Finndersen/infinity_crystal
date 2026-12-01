/*
  21 - Sound: Crown Reactor [Party / Geometry-Aware Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Built specifically for the crystal's 60cm / 106cm architectural split:
  - LOWER 6-RIB PILLAR (0.00 -> 0.566): Deep, moody bass pistons surging upward
    toward the girdle on sub-bass hits (bins 0..5).
  - GIRDLE SEAM (~0.566): Glowing energy collar that ignites as bass charges the crown.
  - UPPER 3-RIB DIAMOND CROWN (0.566 -> 1.00): Brighter, contrasting electric jewel
    zone! Snares, vocals, and treble (bins 7..31) ignite dazzling bursts, shimmering
    facets, and white-hot apex pinches in a bold contrasting color!
*/

var CROWN = 60 / 106 // ~0.566: exact boundary between 6-rib lower pillar & 3-rib diamond crown

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.6
var crownBoost = 0.75 // how dramatically brighter/whiter the diamond crown pops vs. lower body
var palette = 0.0     // 0 = Magenta Body / Cyan-White Crown, 0.5 = Cobalt Body / Gold Crown, 1 = Crimson Body / Ice Crown
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderCrownBoost(v) { crownBoost = v }
export function sliderPalette(v) { palette = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free self-normalizing per-band trackers (volume-independent!)
var bassAvg = 0.0005
var midAvg = 0.0005
var trebAvg = 0.0005

var bassLevel = 0
var crownFlash = 0
var apexSpark = 0
var girdleGlow = 0
var bodyPhase = 0
var crownPhase = 0

var bassCD = 0
var crownCD = 0

// Ascending bass charge pulses inside the lower 6-rib pillar
var MAX_PULSES = 4
var pActive = array(MAX_PULSES)
var pPos = array(MAX_PULSES)
for (var i = 0; i < MAX_PULSES; i++) pActive[i] = 0

function launchBassCharge() {
  for (var i = 0; i < MAX_PULSES; i++) {
    if (pActive[i] == 0) {
      pActive[i] = 1
      pPos[i] = 0.0
      return
    }
  }
}

function activePal() {
  return autoPalette ? wave(paletteDrift + palette * 0.5) : palette
}

function getBodyHue() {
  var pal = activePal()
  if (pal < 0.5) {
    return mix(0.88, 0.65, pal * 2)      // Hot Magenta -> Deep Cobalt
  } else {
    return mod(mix(0.65, 1.00, (pal - 0.5) * 2), 1) // Deep Cobalt -> Deep Crimson
  }
}

function getCrownHue() {
  var pal = activePal()
  if (pal < 0.5) {
    return mix(0.51, 0.11, pal * 2)      // Electric Cyan -> Molten Gold
  } else {
    return mix(0.11, 0.56, (pal - 0.5) * 2) // Molten Gold -> Diamond Ice-Cyan
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.014, 1)
  bassCD = max(0, bassCD - dt)
  crownCD = max(0, crownCD - dt)

  crownFlash = max(0, crownFlash - dt * 5.2)
  apexSpark = max(0, apexSpark - dt * 6.5)
  girdleGlow = max(0, girdleGlow - dt * 4.0)

  var bassSum = 0
  var midSum = 0
  var trebSum = 0

  if (light != -1) {
    for (var b = 0; b < 6; b++) bassSum += frequencyData[b]
    for (var m = 7; m < 18; m++) midSum += frequencyData[m]
    for (var t = 18; t < 32; t++) trebSum += frequencyData[t]
  } else {
    var d = time(0.03)
    bassSum = pow(wave(d), 6) * 0.04
    midSum = pow(wave(d * 2 + 0.35), 6) * 0.03
    trebSum = pow(wave(d * 4 + 0.15), 8) * 0.03
  }

  var ratioThresh = mix(1.85, 1.14, sensitivity)
  var minFloor = mix(0.0012, 0.00015, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var midRatio = midSum / max(midAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor)

  // Continuous normalized bass level for lower pillar glow
  var bassNorm = clamp((bassRatio - 0.65) * 0.9, 0, 1)
  bassLevel = (bassNorm > bassLevel)
    ? mix(bassLevel, bassNorm, 0.55)
    : mix(bassLevel, bassNorm, clamp(dt * 6, 0.02, 0.45))

  // Bass kick -> launch glowing charge pulse up the 6-rib pillar to the girdle
  if (bassRatio > ratioThresh && bassSum > minFloor && bassCD <= 0) {
    launchBassCharge()
    bassCD = 0.13
  }

  // Mids / snares -> ignite the entire 3-rib diamond crown in contrasting bright light!
  if (midRatio > ratioThresh && midSum > minFloor && crownCD <= 0) {
    crownFlash = clamp(0.6 + (midRatio - 1.0) * 0.85, 0.6, 1.0)
    crownCD = 0.09
  }

  // Treble / hi-hats -> dazzling white-hot diamond sparkles racing into the apex tip
  if (trebRatio > ratioThresh && trebSum > minFloor) {
    apexSpark = min(1, max(apexSpark, clamp((trebRatio - 0.9) * 1.1, 0.5, 1.0)))
  }

  var alpha = clamp(dt * 2.5, 0.015, 0.25)
  bassAvg = mix(bassAvg, bassSum, alpha)
  midAvg = mix(midAvg, midSum, alpha)
  trebAvg = mix(trebAvg, trebSum, alpha)

  // Advance bass charge pulses up the lower pillar; when one hits the girdle -> ignite girdle + crown!
  for (var i = 0; i < MAX_PULSES; i++) {
    if (pActive[i] == 1) {
      pPos[i] += 1.45 * dt
      if (pPos[i] >= CROWN) {
        pActive[i] = 0
        girdleGlow = 1.0
        crownFlash = min(1, max(crownFlash, 0.72))
      }
    }
  }

  bodyPhase = mod(bodyPhase + dt * (0.28 + bassLevel * 0.9), 1)
  crownPhase = mod(crownPhase + dt * (0.55 + crownFlash * 1.6 + apexSpark * 1.2), 1)
}

export function render(index) {
  var pct = index / pixelCount
  var bHue = getBodyHue()
  var cHue = getCrownHue()

  // Luminous girdle seam collar right at CROWN (~0.566)
  var girdleDist = abs(pct - CROWN)
  var girdleV = (girdleDist < 0.032) ? pow(1 - girdleDist / 0.032, 1.6) * (0.14 + girdleGlow * 0.86) : 0

  if (pct < CROWN) {
    // --- LOWER 6-RIB PILLAR: Deep, grounded, moody bass reactor ---
    var localP = pct / CROWN // 0 at base -> 1 at girdle
    var ribWave = pow(wave(localP * 3.0 - bodyPhase), 2.4)
    var bodyV = (0.06 + bassLevel * 0.52) * (0.35 + 0.65 * ribWave)

    // Add ascending bass charge pulses climbing toward the girdle
    var pulseV = 0
    for (var i = 0; i < MAX_PULSES; i++) {
      if (pActive[i] == 1) {
        var d = abs(pct - pPos[i])
        if (d < 0.065) {
          pulseV = min(1, pulseV + pow(1 - d / 0.065, 1.6))
        }
      }
    }

    // Keep lower pillar slightly dimmer & more saturated so the crown pops dramatically
    var bodyCap = mix(0.85, 0.62, crownBoost)
    var v = clamp(max(bodyV * bodyCap, pulseV * 0.82), 0, 1)
    if (girdleV > v) {
      hsv(mix(bHue, cHue, 0.5), clamp(1 - girdleV * 0.85, 0.05, 1), pow(girdleV, 1.35))
      return
    }
    var sat = clamp(0.98 - pulseV * 0.35, 0.45, 1)
    hsv(mod(bHue + localP * 0.04, 1), sat, pow(v, 1.65))
  } else {
    // --- UPPER 3-RIB DIAMOND CROWN: Brighter, contrasting electric jewel zone! ---
    var crownP = (pct - CROWN) / (1 - CROWN) // 0 at girdle -> 1 at apex tip
    var facetShimmer = pow(wave(crownP * 5.0 - crownPhase), 2.0)

    // Crown glows noticeably brighter & crisper than the lower body
    var boost = 0.7 + crownBoost * 0.65
    var cV = (0.14 + crownFlash * 0.88 + apexSpark * 0.55 * facetShimmer) * boost

    // Extra blazing diamond focus right at the apex tip on treble/snare peaks
    var tipFocus = pow(crownP, 2.2) * (apexSpark * 0.9 + crownFlash * 0.4)
    var outV = clamp(max(cV, tipFocus) + girdleV * 0.6, 0, 1)

    // Drop saturation toward pure diamond-white on crown flashes & apex pinches!
    var whiteHot = clamp((crownFlash * 0.55 + apexSpark * 0.65 + tipFocus * 0.6) * crownBoost, 0, 0.92)
    var sat = clamp(0.92 - whiteHot, 0.04, 1)

    hsv(mod(cHue + crownP * 0.05, 1), sat, pow(outV, 1.35))
  }
}
