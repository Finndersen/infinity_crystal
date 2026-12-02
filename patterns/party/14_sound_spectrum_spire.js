/*
  14 - Sound: Spectrum Spire (Frequency Equaliser) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  True 32-band FFT frequency equaliser & VU spire mapped up the crystal:
  - Bass (low bins) glows molten gold/magenta in the 6-rib lower column (0..CROWN)
  - Mids glow electric violet/cyan around the girdle
  - Treble (high bins) sparkles ice-white/aqua up inside the 3-rib diamond crown
  - Floating white-hot peak-hold jewels hover and drift gently down as bands peak!
  - sliderMode blends between Full 32-Band Spectrum (0) and Bouncing VU Spire (1).
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var peakHold = 0.65
var eqMode = 0.0 // 0 = 32-band vertical frequency spectrum, 1 = bouncing VU equaliser spire

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderPeakHold(v) { peakHold = v }
export function sliderMode(v) { eqMode = v }

// Noise-gated auto-AGC
var agcI = 45
var gain = 45
var avgEng = 0.08

// Smoothed 32-band spectrum + falling peak-hold markers per band
var bandVal = array(32)
var bandPeak = array(32)

// VU spire state
var vuLevel = 0
var vuPeak = 0
var vuHueDrift = 0

for (var b = 0; b < 32; b++) {
  bandVal[b] = 0
  bandPeak[b] = 0
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  vuHueDrift = mod(vuHueDrift + dt * 0.04, 1)

  var engRaw = 0
  if (light != -1) {
    engRaw = energyAverage
  } else {
    engRaw = 0.015 + pow(wave(time(0.04)), 4) * 0.03
  }

  var cleanEng = max(0, engRaw - NOISE_FLOOR)
  if (cleanEng > 0.0002) {
    var err = 0.45 - avgEng
    agcI = clamp(agcI + err * dt * 18, 5, 320)
    gain = clamp(agcI + err * 10, 5, 360)
  } else {
    agcI = mix(agcI, 45, clamp(dt * 0.5, 0.005, 0.1))
    gain = agcI
  }

  var scale = gain * (0.4 + sensitivity * 3.2)
  var engVal = cleanEng * scale
  avgEng = mix(avgEng, clamp(engVal, 0, 1.5), clamp(dt * 2.5, 0.01, 0.3))

  // Update VU level + floating peak jewel
  var vuTarget = clamp(engVal * 1.15, 0, 1.0)
  vuLevel = (vuTarget > vuLevel)
    ? mix(vuLevel, vuTarget, 0.6)
    : mix(vuLevel, vuTarget, clamp(dt * 5.5, 0.02, 0.45))

  var peakFall = mix(1.4, 0.18, peakHold)
  if (vuLevel > vuPeak) {
    vuPeak = vuLevel
  } else {
    vuPeak = max(0, vuPeak - peakFall * dt)
  }

  // Update all 32 frequency bins with slight treble tilt (natural music rolls off at high Hz)
  for (var b = 0; b < 32; b++) {
    var raw = 0
    if (light != -1) {
      raw = max(0, frequencyData[b] - NOISE_FLOOR * 0.5)
    } else {
      raw = pow(wave(time(0.05) + b * 0.09), 5) * 0.025
    }
    var tilt = 1.0 + (b / 31) * 1.35
    var target = clamp(raw * scale * tilt * 1.5, 0, 1.0)

    bandVal[b] = (target > bandVal[b])
      ? mix(bandVal[b], target, 0.65)
      : mix(bandVal[b], target, clamp(dt * 7.5, 0.02, 0.5))

    if (bandVal[b] > bandPeak[b]) {
      bandPeak[b] = bandVal[b]
    } else {
      bandPeak[b] = max(0, bandPeak[b] - peakFall * 0.9 * dt)
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // --- Mode A: Full 32-band vertical frequency spectrum (base = bass -> apex = treble) ---
  var fBin = pct * 31
  var b0 = floor(fBin)
  var b1 = min(31, b0 + 1)
  var fracB = fBin - b0

  var specV = mix(bandVal[b0], bandVal[b1], fracB)
  var specP = mix(bandPeak[b0], bandPeak[b1], fracB)

  // Curated EQ palette: Base Gold/Magenta (0.94 -> 0.85) -> Mid Violet (0.74) -> Crown Cyan (0.50)
  var specHue = mod(mix(0.95, 0.48, pct), 1)
  // Crisp white peak glint when a band hits near its peak-hold cap
  var peakSpark = (peakHold > 0.05 && specP > 0.25) ? pow(clamp(specP - specV, 0, 1), 1.2) * 0.9 : 0
  var specOutV = clamp(pow(specV, 1.45) + peakSpark * 0.75, 0, 1)
  var specSat = clamp(1.0 - pow(specV, 2.5) * 0.6 - peakSpark * 0.85, 0.05, 1)

  // --- Mode B: Classic Bouncing VU Equaliser Spire with segmented bars & peak jewel ---
  var vuOutV = 0
  var vuSat = 0.95
  var vuHue = mod(mix(0.55, 0.92, pct) + vuHueDrift * 0.2, 1)

  if (pct <= vuLevel) {
    // Subtle dark EQ-bar dividers every ~5% of height for crisp digital equaliser look
    var seg = abs(mod(pct * 22, 1) - 0.5) * 2
    var barMask = (seg > 0.86) ? 0.15 : 1.0
    vuOutV = clamp((0.35 + 0.65 * (pct / max(vuLevel, 0.05))) * barMask, 0, 1)
    vuSat = clamp(1.0 - pow(pct, 2.5) * 0.45, 0.2, 1)
  }

  // Floating white-hot peak-hold jewel hovering above the bouncing VU level
  if (peakHold > 0.05 && vuPeak > 0.04) {
    var dPeak = abs(pct - vuPeak)
    if (dPeak < 0.022) {
      var jv = pow(1 - dPeak / 0.022, 1.5)
      if (jv > vuOutV) {
        vuOutV = jv
        vuSat = 0.08
      }
    }
  }

  // Smoothly blend between Spectrum mode (0) and VU Spire mode (1)
  var outV = mix(specOutV, vuOutV, eqMode)
  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }
  var outH = mod(mix(specHue, vuHue, eqMode), 1)
  var outS = mix(specSat, vuSat, eqMode)

  hsv(outH, outS, pow(clamp(outV, 0, 1), 1.4))
}
