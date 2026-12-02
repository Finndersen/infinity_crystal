/*
  16 - Sound: Spectral Ripples (3-Zone Musical Ripples) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Scale-free 3-band musical ripple visualizer spanning the full crystal height:
  - Bass kicks (low bins): launch molten gold & hot magenta ripples upward from the base
  - Mids / vocals / snares: launch electric violet ripples outward from the mid-column & girdle
  - Treble / hi-hats: launch icy cyan & white-hot diamond ripples inside the top 31cm crown (75..106cm)
  - Ripples glide smoothly across the full height of the crystal into dark mirror space!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var rippleSpeed = 0.55
var trailFade = 0.65
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderRippleSpeed(v) { rippleSpeed = v }
export function sliderTrailFade(v) { trailFade = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free self-normalizing per-band envelopes (no energyAverage scale mismatch)
var bassAvg = 0.003
var midAvg = 0.003
var trebAvg = 0.002

var bassCD = 0
var midCD = 0
var trebCD = 0

var bassGlow = 0
var midGlow = 0
var trebGlow = 0
var hueDrift = 0

var MAX_RINGS = 14
var rActive = array(MAX_RINGS)
var rOrigin = array(MAX_RINGS)
var rDist = array(MAX_RINGS)
var rLife = array(MAX_RINGS)
var rHue = array(MAX_RINGS)
var rWidth = array(MAX_RINGS)

for (var r = 0; r < MAX_RINGS; r++) rActive[r] = 0

function emitRing(origin, hue, strength, width) {
  var slot = -1
  var minLife = 99
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 0) {
      slot = r
      break
    }
    if (rLife[r] < minLife) {
      minLife = rLife[r]
      slot = r
    }
  }
  rActive[slot] = 1
  rOrigin[slot] = origin
  rDist[slot] = 0.0
  rLife[slot] = clamp(strength, 0.65, 1.0)
  rHue[slot] = mod(hue, 1)
  rWidth[slot] = width
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.014, 1)
  hueDrift = paletteDrift
  bassCD = max(0, bassCD - dt)
  midCD = max(0, midCD - dt)
  trebCD = max(0, trebCD - dt)

  // Raw per-band sums (never divided down, preserving 16.16 fixed-point resolution)
  var bassSum = 0
  var midSum = 0
  var trebSum = 0
  var engRaw = 0

  if (light != -1) {
    engRaw = energyAverage
    for (var b = 0; b < 5; b++) bassSum += max(0, frequencyData[b] - NOISE_FLOOR)
    for (var m = 5; m < 16; m++) midSum += max(0, frequencyData[m] - NOISE_FLOOR)
    for (var t = 16; t < 32; t++) trebSum += max(0, frequencyData[t] - NOISE_FLOOR)
  } else {
    engRaw = 0.03
    bassSum = pow(wave(time(0.025)), 6) * 0.05
    midSum = pow(wave(time(0.032) + 0.33), 6) * 0.04
    trebSum = pow(wave(time(0.019) + 0.66), 6) * 0.035
  }

  // Silence gate
  var hasAudio = (engRaw > 0.0005 || (bassSum + midSum + trebSum) > 0.0008) ? 1 : 0

  // Sensitivity controls trigger ratio threshold (high sens = lower ratio needed)
  var ratioThresh = mix(1.85, 1.18, sensitivity)
  var minFloor = mix(0.0025, 0.0004, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var midRatio = midSum / max(midAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor * 0.7)

  // 1. BASS -> warm gold/magenta ripples launching up from the base (0.04..0.14)
  if (hasAudio && bassSum > minFloor && bassRatio > ratioThresh && bassCD <= 0) {
    var bStr = clamp((bassRatio - 1.0) * 0.75 + 0.55, 0.65, 1.0)
    var bHue = mod(0.95 + (random(1) - 0.5) * 0.14 + hueDrift, 1) // warm bass family
    emitRing(0.05 + random(0.08), bHue, bStr, 0.055)
    bassGlow = min(1.0, bassGlow + bStr * 0.85)
    bassCD = 0.14
  }

  // 2. MIDS -> contrasting ripples radiating from the mid-column & girdle (0.38..CROWN)
  if (hasAudio && midSum > minFloor && midRatio > ratioThresh * 1.02 && midCD <= 0) {
    var mStr = clamp((midRatio - 1.0) * 0.7 + 0.5, 0.6, 1.0)
    var mHue = mod(0.76 + (random(1) - 0.5) * 0.12 + hueDrift, 1) // mid family
    emitRing(0.38 + random(CROWN - 0.36), mHue, mStr, 0.045)
    midGlow = min(1.0, midGlow + mStr * 0.8)
    midCD = 0.13
  }

  // 3. TREBLE -> crisp diamond ripples sparking inside the top 31cm crown (CROWN..0.96)
  if (hasAudio && trebSum > minFloor * 0.65 && trebRatio > ratioThresh * 1.04 && trebCD <= 0) {
    var tStr = clamp((trebRatio - 1.0) * 0.7 + 0.55, 0.6, 1.0)
    var tHue = mod(0.52 + (random(1) - 0.5) * 0.09 + hueDrift, 1) // crown family
    emitRing(CROWN + 0.04 + random(0.95 - CROWN - 0.04), tHue, tStr, 0.036)
    trebGlow = min(1.0, trebGlow + tStr * 0.85)
    trebCD = 0.10
  }

  // Smoothly track rolling per-band averages (fast enough to adapt, slow enough to keep transients crisp)
  var avgRate = clamp(dt * 2.2, 0.015, 0.2)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  midAvg = mix(midAvg, max(midSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)

  // Decay zone anchor glows cleanly back to dark
  var glowDecay = clamp(dt * 4.5, 0.02, 0.45)
  bassGlow = max(0, bassGlow - glowDecay)
  midGlow = max(0, midGlow - glowDecay)
  trebGlow = max(0, trebGlow - glowDecay * 1.2)

  // Advance ripples across the full crystal height
  var spd = 0.32 + rippleSpeed * 0.95
  var drain = mix(1.35, 0.32, trailFade)
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      rDist[r] += spd * dt
      rLife[r] -= drain * dt
      if (rLife[r] <= 0 || rDist[r] > 1.15) {
        rActive[r] = 0
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Subtle zone-origin pulse anchors (base bass glow, girdle mid glow, apex treble shimmer)
  var anchorV = 0
  var anchorH = 0.75
  if (pct < 0.22 && bassGlow > 0.02) {
    var bv = pow(1 - pct / 0.22, 2.0) * bassGlow * 0.55
    if (bv > anchorV) { anchorV = bv; anchorH = 0.96 }
  }
  var dMid = abs(pct - 0.54)
  if (dMid < 0.12 && midGlow > 0.02) {
    var mv = pow(1 - dMid / 0.12, 2.0) * midGlow * 0.45
    if (mv > anchorV) { anchorV = mv; anchorH = 0.76 }
  }
  if (pct > CROWN && trebGlow > 0.02) {
    var tv = pow((pct - CROWN) / (1 - CROWN), 1.6) * trebGlow * 0.55
    if (tv > anchorV) { anchorV = tv; anchorH = 0.52 }
  }

  // Sum expanding ripples (dual wave fronts travelling both up & down from origin)
  var ringV = 0
  var ringH = anchorH
  var bestRing = 0
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      var d = abs(pct - rOrigin[r])
      var edgeDist = abs(d - rDist[r])
      var w = rWidth[r]
      if (edgeDist < w) {
        var v = pow(1 - edgeDist / w, 1.8) * rLife[r]
        if (v > bestRing) {
          bestRing = v
          ringH = rHue[r]
        }
        ringV = min(1, ringV + v)
      }
    }
  }

  var totalV = clamp(max(anchorV, ringV), 0, 1)
  if (totalV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  var outH = (ringV >= anchorV) ? ringH : anchorH
  // Crisp white-hot specular crest on bright ripple peaks (pops in two-way mirror reflections)
  var sat = clamp(1.0 - pow(ringV, 2.4) * 0.75 - pow(anchorV, 2.5) * 0.35, 0.06, 1)
  hsv(outH, sat, pow(totalV, 1.45))
}
