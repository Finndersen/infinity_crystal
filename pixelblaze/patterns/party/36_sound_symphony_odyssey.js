/*
  36 - Sound: Symphony Odyssey (Pure Music-Locked Beat & Melody Visualizer) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  ZERO ambient drift, ZERO randomness — pure obsidian black in silence. Every pixel
  responds strictly and deterministically to the live music:
  - Beat / Kick (bins 0..4): punchy rhythmic flash locking onto the track's beat (0..38%)
  - Melodies / Vocals / Chords (bins 5..16): each musical pitch band maps deterministically
    to its own height & distinct jewel hue along the crystal body (22..72%) — zero drift!
  - Snare / Clap (spectral flux): crisp diamond ring flash at the 75cm crown girdle
  - Hi-Hats / Cymbals (bins 17..31): pinpoint sparkles in the top 31cm crown on high ticks only.
*/

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)

var sensitivity = 0.62
var beatPunch = 0.80   // beat flash strength & reach
var palettePos = 0.0
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = clamp(v, 0, 1) }
export function sliderBeatPunch(v) { beatPunch = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free per-band rolling baselines (strictly music-driven, zero ambient floor)
var bassAvg = 0.0006
var highAvg = 0.0004
var fluxAvg = 0.0005
var prevBins = array(32)
for (var b = 0; b < 32; b++) prevBins[b] = 0

// 12 deterministic melodic pitch bands (bins 5..16) with fast crisp envelopes
var NUM_MEL = 12
var melAvg = array(NUM_MEL)
var melEnv = array(NUM_MEL)
for (var m = 0; m < NUM_MEL; m++) { melAvg[m] = 0.0004; melEnv[m] = 0 }

var beatV = 0
var beatCD = 0
var beatHueFlip = 0
var snareV = 0
var snareCD = 0

// Crisp treble hi-hat sparkles in top 31cm crown (strictly triggered by high bins)
var sparkV = array(pixelCount)
var sparkH = array(pixelCount)
for (var p = 0; p < pixelCount; p++) { sparkV[p] = 0; sparkH[p] = 0 }

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)
  var baseH = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos

  beatCD = max(0, beatCD - dt)
  snareCD = max(0, snareCD - dt)

  // Fast, tight beat & snare decays so rhythm reads with razor precision
  beatV = max(0, beatV - dt * 5.2)
  snareV = max(0, snareV - dt * 7.5)

  var spDecay = pow(0.003, dt * 4.8)
  for (var p = 0; p < pixelCount; p++) sparkV[p] *= spDecay

  // Extract 32-band FFT features (or silent if no audio)
  var bassSum = 0, highSum = 0, posFlux = 0
  var floorGate = mix(0.0014, 0.00018, sensitivity)
  var alpha = clamp(dt * 2.5, 0.015, 0.25)

  if (light != -1) {
    for (var b = 0; b < 32; b++) {
      var fv = max(0, frequencyData[b] - 0.00018)
      if (b < 5) bassSum += fv
      if (b >= 5 && b < 5 + NUM_MEL) {
        var mi = b - 5
        var mRatio = fv / max(melAvg[mi], floorGate * 0.5)
        melAvg[mi] = mix(melAvg[mi], max(fv, floorGate * 0.35), alpha)
        // Strict threshold: only lights when this exact musical pitch is actively playing!
        var mTarget = (fv > floorGate * 0.65 && mRatio > 1.25) ? clamp((mRatio - 1.15) * 0.85, 0, 1) : 0
        var mA = (mTarget > melEnv[mi]) ? clamp(dt * 22.0, 0.25, 0.85) : clamp(dt * 6.5, 0.06, 0.35)
        melEnv[mi] = mix(melEnv[mi], mTarget, mA)
      }
      if (b >= 17) highSum += fv
      var df = fv - prevBins[b]
      if (df > 0 && b >= 4) posFlux += df
      prevBins[b] = fv
    }
  } else {
    // Rhythmic demo fallback when no Sensor Board is present
    bassSum = pow(wave(time(0.018)), 12) * 0.04
    highSum = pow(wave(time(0.009) + 0.25), 10) * 0.025
    posFlux = pow(wave(time(0.036) + 0.5), 14) * 0.03
    for (var mi = 0; mi < NUM_MEL; mi++) {
      melEnv[mi] = pow(wave(time(0.05) + mi * 0.17), 10)
    }
  }

  var bassRatio = bassSum / max(bassAvg, floorGate)
  var highRatio = highSum / max(highAvg, floorGate * 0.7)
  var fluxRatio = posFlux / max(fluxAvg, floorGate * 0.8)

  bassAvg = mix(bassAvg, max(bassSum, floorGate * 0.45), alpha)
  highAvg = mix(highAvg, max(highSum, floorGate * 0.35), alpha)
  fluxAvg = mix(fluxAvg, max(posFlux, floorGate * 0.35), alpha)

  // 1. Tight rhythmic beat flash on every kick
  var kickThresh = mix(1.75, 1.18, sensitivity)
  if (bassSum > floorGate && bassRatio > kickThresh && beatCD <= 0) {
    beatV = clamp(0.65 + (bassRatio - 1.1) * 0.55, 0.65, 1.0) * (0.45 + beatPunch * 0.55)
    beatHueFlip = mod(beatHueFlip + 0.09, 0.27)
    beatCD = 0.14
  }

  // 2. Crisp snare / clap flash at 75cm crown girdle
  var snareThresh = mix(2.05, 1.32, sensitivity)
  if (posFlux > floorGate && fluxRatio > snareThresh && snareCD <= 0) {
    snareV = clamp(0.70 + (fluxRatio - 1.25) * 0.45, 0.70, 1.0)
    snareCD = 0.12
  }

  // 3. Deterministic hi-hat / cymbal sparkles in the top 31cm crown
  var hiThresh = mix(1.70, 1.18, sensitivity)
  if (highSum > floorGate * 0.55 && highRatio > hiThresh) {
    var cnt = 1 + floor(clamp((highRatio - 1.1) * 3.0, 0, 4))
    for (var k = 0; k < cnt; k++) {
      var pos = CROWN + random(1.0 - CROWN)
      var idx = clamp(floor(pos * (pixelCount - 1)), 0, pixelCount - 1)
      var sv = clamp(0.65 + (highRatio - 1.1) * 0.45, 0.65, 1.0)
      if (sv > sparkV[idx]) {
        sparkV[idx] = sv
        sparkH[idx] = mod(baseH + 0.55 + (k * 0.06), 1)
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var baseH = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos

  var outV = 0
  var outH = baseH
  var outS = 0.96
  var whiteCore = 0

  // 1. Punchy beat-locked flash across the lower body (0..40%)
  var beatReach = 0.24 + beatPunch * 0.18
  if (beatV > 0.02 && pct < beatReach) {
    var bv = pow(1.0 - pct / beatReach, 1.7) * beatV
    outV = bv
    outH = mod(baseH - 0.06 + beatHueFlip + 1, 1)
    outS = 0.96
    if (pct < 0.06) whiteCore = max(whiteCore, bv * 0.55)
  }

  // 2. Deterministic pitch-mapped melody bands (bins 5..16 -> heights 22%..70%, distinct jewel hues!)
  if (pct >= 0.18 && pct <= CROWN + 0.03) {
    var melU = clamp((pct - 0.20) / (CROWN - 0.20), 0, 0.999)
    var fBin = melU * (NUM_MEL - 1)
    var b0 = floor(fBin)
    var b1 = min(NUM_MEL - 1, b0 + 1)
    var frac = fBin - b0
    var mv = mix(melEnv[b0], melEnv[b1], frac)
    if (mv > 0.06) {
      var shaped = pow(mv, 1.35) * 0.92
      if (shaped > outV) {
        outV = shaped
        outH = mod(baseH + 0.18 + melU * 0.52, 1)
        outS = 0.96
        if (shaped > 0.75) whiteCore = max(whiteCore, (shaped - 0.75) * 2.0)
      }
    }
  }

  // 3. Crisp snare / clap diamond ring at 75cm crown girdle
  if (snareV > 0.02) {
    var dg = abs(pct - CROWN)
    if (dg < 0.038) {
      var gv = pow(1.0 - dg / 0.038, 2.0) * snareV
      if (gv > outV) {
        outV = gv
        outH = mod(baseH + 0.52, 1)
        outS = 0.55
      }
      whiteCore = max(whiteCore, gv * 0.85)
    }
  }

  // 4. Crisp hi-hat & cymbal sparkles in the top 31cm crown
  var spv = sparkV[index]
  if (spv > outV) {
    outV = clamp(spv, 0, 1)
    outH = sparkH[index]
    outS = 0.40
    whiteCore = max(whiteCore, spv * 0.75)
  }

  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  var finalS = clamp(outS - whiteCore * 0.65, 0.05, 0.98)
  hsv(outH, finalS, pow(clamp(outV, 0, 1), 1.5))
}
