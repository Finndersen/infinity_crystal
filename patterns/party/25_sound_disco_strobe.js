/*
  25 - Sound: Disco Strobe (High-Energy Beat Strobe & Mirrorball) [Party / Peak E4]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Club-grade architectural disco strobe + mirrorball synced to live music:
  - Bass kicks snap razor-sharp high-contrast strobes alternating across crystal zones:
      lower 6-rib column <-> top 31cm diamond crown <-> disco zebra bands <-> full double-tap!
  - Snares & spectral flux spikes snap contrasting collar/mid-bar flashes independently of volume
  - Treble & hi-hats scatter blazing white-hot disco mirrorball glints across the facets
  - Pitch-black mirror glass between hits makes every beat strobe hit with maximum punch!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var strobeDecay = 0.35   // 0 = razor-sharp 35ms strobe snap, 1 = punchy 220ms club pulse
var mirrorball = 0.65    // treble disco mirrorball sparkle intensity
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderStrobeDecay(v) { strobeDecay = v }
export function sliderMirrorball(v) { mirrorball = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free per-band + spectral flux baselines
var bassAvg = 0.003
var trebAvg = 0.002
var fluxAvg = 0.15
var prevBins = array(32)
for (var b = 0; b < 32; b++) prevBins[b] = 0

var bassCD = 0
var fluxCD = 0
var trebCD = 0

// Beat strobe state
var beatCount = 0
var strobeMode = 0       // 0 = lower body, 1 = crown, 2 = zebra disco bands, 3 = full crystal
var strobeV = 0
var strobeHue = 0.9
var strobeWhite = 0.5
var doubleTapTimer = 0   // fires a crisp second mini-strobe ~65ms after big drops!
var zebraFlip = 0

// Snare / spectral flux mid-collar accent flash
var snareV = 0
var snareHue = 0.52

// Disco mirrorball pinpoint sparkle buffer
var glintV = array(pixelCount)
var glintH = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  glintV[p] = 0
  glintH[p] = 0.55
}

// Curated high-energy disco jewel palette (Hot Magenta, Electric Cyan, Club Gold, Ultraviolet, Emerald)
function discoHue(step) {
  var shift = autoPalette ? paletteDrift : 0
  var k = step % 5
  if (k == 0) return mod(0.90 + shift, 1) // hot magenta
  if (k == 1) return mod(0.52 + shift, 1) // electric cyan
  if (k == 2) return mod(0.11 + shift, 1) // disco gold
  if (k == 3) return mod(0.76 + shift, 1) // ultraviolet
  return mod(0.38 + shift, 1)             // laser emerald
}

function popMirrorball(count, baseHue, crownBias) {
  var cStart = floor(CROWN * pixelCount)
  for (var i = 0; i < count; i++) {
    var idx = (crownBias && random(1) < 0.55)
      ? clamp(cStart + floor(random(pixelCount - cStart)), cStart, pixelCount - 1)
      : floor(random(pixelCount))
    glintV[idx] = 0.85 + random(0.15)
    glintH[idx] = mod(baseHue + (random(1) - 0.5) * 0.14, 1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.018, 1)

  bassCD = max(0, bassCD - dt)
  fluxCD = max(0, fluxCD - dt)
  trebCD = max(0, trebCD - dt)

  // Razor-sharp strobe decay (0% = ~35ms snap, 100% = ~220ms club pulse)
  var strobeRate = mix(28.0, 4.5, strobeDecay)
  strobeV = max(0, strobeV - dt * strobeRate)
  snareV = max(0, snareV - dt * mix(22.0, 5.5, strobeDecay))

  // Fast mirrorball glint decay so sparkles stay crisp like spinning facets
  var gDecay = pow(0.004, dt * 4.5)
  for (var p = 0; p < pixelCount; p++) {
    glintV[p] *= gDecay
  }

  // Handle crisp double-tap club strobe on heavy bass drops
  if (doubleTapTimer > 0) {
    doubleTapTimer -= dt
    if (doubleTapTimer <= 0) {
      strobeV = 1.0
      strobeWhite = 0.92
      popMirrorball(floor(4 + mirrorball * 8), strobeHue, 0)
    }
  }

  // Raw per-band sums + normalized spectral flux
  var bassSum = 0
  var trebSum = 0
  var totalSpec = 0
  var posFlux = 0
  var engRaw = 0

  if (light != -1) {
    engRaw = energyAverage
    for (var b = 0; b < 32; b++) {
      var val = max(0, frequencyData[b] - NOISE_FLOOR)
      totalSpec += val
      if (b < 5) bassSum += val
      if (b >= 16) trebSum += val
      var df = val - prevBins[b]
      if (df > 0) posFlux += df
      prevBins[b] = val
    }
  } else {
    engRaw = 0.04
    bassSum = pow(wave(time(0.016)), 9) * 0.06
    trebSum = pow(wave(time(0.008) + 0.5), 7) * 0.035
    totalSpec = bassSum + trebSum + 0.01
    posFlux = bassSum * 0.8
  }

  var hasAudio = (engRaw > 0.0005 || totalSpec > 0.0008) ? 1 : 0
  var normFlux = (totalSpec > 0.0008) ? clamp(posFlux / totalSpec, 0, 1.5) : 0

  var ratioThresh = mix(1.85, 1.16, sensitivity)
  var minFloor = mix(0.0025, 0.0004, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor * 0.7)
  var fluxRatio = normFlux / max(fluxAvg, 0.08)

  // 1. BASS KICK -> high-contrast alternating zone disco strobe!
  if (hasAudio && bassSum > minFloor && bassRatio > ratioThresh && bassCD <= 0) {
    beatCount++
    strobeHue = discoHue(beatCount)
    zebraFlip = 1 - zebraFlip

    // Big drop / massive kick -> full-crystal white-hot double-tap strobe!
    if (bassRatio > ratioThresh * 1.42) {
      strobeMode = 3
      strobeV = 1.0
      strobeWhite = 0.88
      doubleTapTimer = 0.075
    } else {
      // Alternate crisply: Lower 6-rib column (0) -> Top 31cm crown (1) -> Zebra disco rings (2)
      strobeMode = beatCount % 3
      strobeV = 1.0
      strobeWhite = (strobeMode == 1) ? 0.65 : 0.35
    }

    if (mirrorball > 0.05) {
      popMirrorball(floor(3 + mirrorball * 7), strobeHue, 1)
    }
    bassCD = 0.13
  }

  // 2. SNARE / SPECTRAL FLUX -> contrasting disco collar & mid-bar snap!
  if (hasAudio && totalSpec > minFloor * 1.5 && fluxRatio > ratioThresh * 1.12 && normFlux > 0.17 && fluxCD <= 0) {
    snareV = 1.0
    snareHue = discoHue(beatCount + 2)
    if (mirrorball > 0.05) {
      popMirrorball(floor(2 + mirrorball * 5), snareHue, 1)
    }
    fluxCD = 0.11
  }

  // 3. TREBLE / HI-HAT -> crisp spinning mirrorball pinpoint glints!
  if (hasAudio && mirrorball > 0.05 && trebSum > minFloor * 0.65 && trebRatio > ratioThresh * 1.02 && trebCD <= 0) {
    popMirrorball(floor(2 + mirrorball * 6), discoHue(beatCount + 1), 1)
    trebCD = 0.055
  }

  var avgRate = clamp(dt * 2.2, 0.015, 0.2)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)
  fluxAvg = mix(fluxAvg, max(normFlux, 0.08), avgRate)
}

export function render(index) {
  var pct = index / pixelCount
  var outV = 0
  var outH = strobeHue
  var outS = 0.92

  // 1. Main Beat Strobe Layer (geometric alternating zones)
  if (strobeV > 0.02) {
    var mask = 0
    if (strobeMode == 0) {
      // Lower 6-rib column strobe (0..75cm)
      mask = (pct < CROWN) ? 1.0 : 0.0
    } else if (strobeMode == 1) {
      // Top 31cm diamond crown strobe (75..106cm)
      mask = (pct >= CROWN) ? 1.0 : 0.0
    } else if (strobeMode == 2) {
      // Razor-sharp disco zebra bands alternating on/off along the full crystal
      var seg = floor(pct * 10) % 2
      mask = (seg == zebraFlip) ? 1.0 : 0.0
    } else {
      // Full-crystal white-hot club double-tap strobe
      mask = 1.0
    }

    if (mask > 0) {
      outV = strobeV * mask
      outH = strobeHue
      outS = clamp(1.0 - strobeWhite * outV, 0.04, 1)
    }
  }

  // 2. Snare / Spectral Flux Collar & Mid-Bar Snap (at 75cm crown collar + 35cm mid-ring)
  if (snareV > 0.02) {
    var dCrown = abs(pct - CROWN)
    var dMid = abs(pct - 0.34)
    var ring = 0
    if (dCrown < 0.055) ring = max(ring, pow(1 - dCrown / 0.055, 1.5))
    if (dMid < 0.045) ring = max(ring, pow(1 - dMid / 0.045, 1.5))
    var sv = ring * snareV
    if (sv > outV) {
      outV = sv
      outH = snareHue
      outS = clamp(0.65 - sv * 0.55, 0.06, 1)
    }
  }

  // 3. Disco Mirrorball Pinpoint Diamond Glints (white-hot specular pops)
  var gv = glintV[index]
  if (gv > outV && gv > 0.02) {
    outV = gv
    outH = glintH[index]
    outS = clamp(0.45 - gv * 0.42, 0.02, 0.6)
  }

  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  // Punchy linear-ish response for crisp club strobe snap
  hsv(outH, outS, pow(clamp(outV, 0, 1), 1.2))
}
