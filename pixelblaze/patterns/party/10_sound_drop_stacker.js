/*
  10 - Sound: Drop Stacker (Beat & Melody Layered Stacker) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Tight beat-locked, Tetris-rainbow musical stacker:
  - Kick beats (bins 0..4) drop glowing Tetris blocks from the apex whose size scales
    with beat loudness (2-5 LEDs), gliding calmly down and stacking from the base up
  - Melodic notes (bins 5..24) drop crisp 1-2 LED jewel slivers colored by pitch
  - Every drop gets a distinct Tetris rainbow color (never two identical hues in a row)
  - Crossing the 75cm crown enters electric overcharge, shattering cleanly at the apex!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var blockSize = 0.45   // scales overall tile thickness (compact 1-5 LED tiles!)
var dropSpeed = 0.35   // calm, readable falling speed
var autoPalette = 1
var paletteDrift = 0

export function sliderSensitivity(v) { sensitivity = clamp(v, 0, 1) }
export function sliderBlockSize(v) { blockSize = clamp(v, 0, 1) }
export function sliderDropSpeed(v) { dropSpeed = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

// Distinct 7-color Tetris rainbow hues: Red, Orange, Yellow, Green, Cyan, Blue, Magenta
var TETRIS_COUNT = 7
var tetrisHues = array(TETRIS_COUNT)
tetrisHues[0] = 0.00  // Red
tetrisHues[1] = 0.08  // Orange
tetrisHues[2] = 0.16  // Yellow
tetrisHues[3] = 0.33  // Green
tetrisHues[4] = 0.51  // Cyan
tetrisHues[5] = 0.66  // Blue
tetrisHues[6] = 0.83  // Magenta
var lastColorIdx = 0

function pickDistinctColor(preferredIdx) {
  var idx = mod(floor(preferredIdx), TETRIS_COUNT)
  if (idx == lastColorIdx) idx = mod(idx + 2, TETRIS_COUNT)
  lastColorIdx = idx
  var drift = autoPalette ? paletteDrift : 0
  return mod(tetrisHues[idx] + drift, 1)
}

// Scale-free per-band baselines + onset trackers
var bassAvg = 0.002
var midAvg = 0.0015
var prevBass = 0
var prevMid = 0
var beatCD = 0
var melCD = 0
var overchargePhase = 0

// Up to 8 simultaneous smoothly-falling beat & melody tiles
var MAX_FALL = 8
var fActive = array(MAX_FALL)
var fPos = array(MAX_FALL)
var fVel = array(MAX_FALL)
var fSize = array(MAX_FALL) // height in normalized 0..1 units
var fHue = array(MAX_FALL)
var fIsBeat = array(MAX_FALL)
for (var i = 0; i < MAX_FALL; i++) fActive[i] = 0

var stackHeight = 0.0
var shatterTimer = 0
var slamFlash = 0
var slamPos = 0

var stackH = array(pixelCount)
var stackV = array(pixelCount)
for (var p = 0; p < pixelCount; p++) { stackH[p] = 0.6; stackV[p] = 0 }

function triggerShatter() {
  shatterTimer = 0.95
  for (var i = 0; i < MAX_FALL; i++) fActive[i] = 0
}

function spawnDrop(sizeNorm, hue, isBeat) {
  for (var i = 0; i < MAX_FALL; i++) {
    if (fActive[i] == 0) {
      fActive[i] = 1
      fPos[i] = 1.0
      var baseSpd = 0.16 + dropSpeed * 0.44
      fVel[i] = isBeat ? baseSpd : (baseSpd * 0.85)
      fSize[i] = sizeNorm
      fHue[i] = mod(hue, 1)
      fIsBeat[i] = isBeat
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.005, 1)
  beatCD = max(0, beatCD - dt)
  melCD = max(0, melCD - dt)
  slamFlash = max(0, slamFlash - dt * 6.0)
  overchargePhase = mod(overchargePhase + dt * 4.2, 1)

  var bassSum = 0, midSum = 0, peakBin = 5, peakVal = 0, totalSpec = 0
  if (light != -1) {
    for (var b = 0; b < 32; b++) {
      var val = max(0, frequencyData[b] - NOISE_FLOOR)
      totalSpec += val
      if (b < 5) bassSum += val
      if (b >= 5 && b <= 24) {
        midSum += val
        if (val > peakVal) { peakVal = val; peakBin = b }
      }
    }
  } else {
    bassSum = pow(wave(time(0.025)), 12) * 0.045
    midSum = pow(wave(time(0.038) + 0.35), 11) * 0.025
    peakBin = 5 + floor(wave(time(0.09)) * 18)
    totalSpec = bassSum + midSum + 0.005
  }

  var minFloor = mix(0.0024, 0.0004, sensitivity)
  var hasAudio = (totalSpec > minFloor * 1.25) ? 1 : 0
  var bassRatio = bassSum / max(bassAvg, minFloor)
  var midRatio = midSum / max(midAvg, minFloor * 0.85)
  var bassRising = (bassSum > prevBass * 1.08) ? 1 : 0
  var midRising = (midSum > prevMid * 1.12) ? 1 : 0
  prevBass = mix(prevBass, bassSum, clamp(dt * 18, 0.1, 0.8))
  prevMid = mix(prevMid, midSum, clamp(dt * 18, 0.1, 0.8))

  var avgRate = clamp(dt * 2.0, 0.015, 0.20)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  midAvg = mix(midAvg, max(midSum, minFloor * 0.4), avgRate)

  if (shatterTimer > 0) {
    shatterTimer -= dt
    var decay = pow(0.02, dt * 2.0)
    for (var p = 0; p < pixelCount; p++) {
      stackV[p] *= decay
      if (shatterTimer > 0.45 && random(1) < 0.08) stackV[p] = min(1, stackV[p] + 0.55)
    }
    if (shatterTimer <= 0) {
      stackHeight = 0
      for (var q = 0; q < pixelCount; q++) stackV[q] = 0
    }
    return
  }

  var sizeScale = 0.55 + blockSize * 1.15

  // 1. Tight beat-locked bass drops (rising kick transient -> distinct Tetris rainbow block!)
  var kickThresh = mix(2.05, 1.38, sensitivity)
  if (hasAudio && bassRising && bassSum > minFloor && bassRatio > kickThresh && beatCD <= 0) {
    var strength = clamp((bassRatio - 1.25) * 0.65, 0.15, 1.0)
    if (stackHeight >= CROWN + 0.12 && strength > 0.78) {
      triggerShatter()
    } else {
      var sz = (0.014 + strength * 0.024) * sizeScale
      var h = pickDistinctColor(lastColorIdx + 1 + floor(random(3)))
      spawnDrop(sz, h, 1)
    }
    beatCD = 0.30 // crisp beat lock without double-triggering
  }

  // 2. Smaller melody slivers on crisp note onsets, colored by pitch in the rainbow
  var melThresh = mix(2.05, 1.42, sensitivity)
  if (hasAudio && midRising && midSum > minFloor * 0.9 && midRatio > melThresh && melCD <= 0) {
    var pitchNorm = clamp((peakBin - 5) / 19.0, 0, 1)
    var mSz = (0.007 + clamp((midRatio - 1.2) * 0.008, 0, 0.008)) * sizeScale
    var mHue = pickDistinctColor(floor(pitchNorm * TETRIS_COUNT))
    spawnDrop(mSz, mHue, 0)
    melCD = 0.34
  }

  // Advance all falling drops & stack them cleanly onto the rising Tetris tower
  for (var i = 0; i < MAX_FALL; i++) {
    if (fActive[i] == 1) {
      fPos[i] -= fVel[i] * dt
      if (fPos[i] <= stackHeight) {
        var newTop = min(1.0, stackHeight + fSize[i])
        var i0 = clamp(floor(stackHeight * (pixelCount - 1)), 0, pixelCount - 1)
        var i1 = clamp(ceil(newTop * (pixelCount - 1)), 0, pixelCount - 1)
        for (var k = i0; k <= i1; k++) {
          stackH[k] = fHue[i]
          // Crisp edge shading on multi-LED blocks so each Tetris piece stands out clearly
          stackV[k] = (k == i0 && i1 > i0 + 1) ? 0.55 : (fIsBeat[i] ? 0.92 : 0.78)
        }
        slamPos = newTop
        slamFlash = fIsBeat[i] ? 0.85 : 0.45
        stackHeight = newTop
        fActive[i] = 0
        if (stackHeight >= 0.97) {
          triggerShatter()
          return
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Shatter sequence
  if (shatterTimer > 0) {
    var sv = stackV[index]
    if (sv < 0.01) { hsv(0, 0, 0); return }
    hsv(stackH[index], clamp(1.0 - shatterTimer * 0.7, 0.1, 1), pow(sv, 1.5))
    return
  }

  // 1. Check falling drops (clean 1-5 LED glowing tiles gliding down through dark glass)
  for (var i = 0; i < MAX_FALL; i++) {
    if (fActive[i] == 1) {
      if (pct >= fPos[i] && pct <= fPos[i] + fSize[i]) {
        var localU = (pct - fPos[i]) / max(fSize[i], 0.005)
        var sat = fIsBeat[i] ? (0.35 + localU * 0.55) : 0.92
        hsv(fHue[i], sat, 1.0)
        return
      }
    }
  }

  // 2. Stacked musical tower from base (0.0 -> stackHeight)
  if (pct <= stackHeight && stackV[index] > 0.01) {
    var v = stackV[index]
    var h = stackH[index]
    var s = 0.94

    // Subtle slam glint right where the latest drop landed
    if (slamFlash > 0.02) {
      var ds = abs(pct - slamPos)
      if (ds < 0.03) {
        var gf = (1.0 - ds / 0.03) * slamFlash
        v = min(1, v + gf * 0.4)
        s = clamp(s - gf * 0.6, 0.15, 1)
      }
    }

    // Electric crown overcharge shimmer once stack enters top 31cm crown
    if (stackHeight >= CROWN && pct >= CROWN) {
      var oc = 0.5 + 0.5 * wave(pct * 12 - overchargePhase)
      s = clamp(s - oc * 0.45, 0.25, 1)
      v = min(1, v + oc * 0.25)
    }

    hsv(h, s, pow(clamp(v, 0, 1), 1.55))
    return
  }

  hsv(0, 0, 0)
}
