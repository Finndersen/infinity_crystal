/*
  11 - Sound: Frequency Fountain & Crown Lightning [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Scale-independent, self-normalizing per-band beat detection! Works at ANY
  volume (even with the Sensor Board muffled inside the 3D-printed base):
  - Sub-Bass (bins 0..4): fires heavy molten magenta/gold orbs up the 6-rib lower body (0..CROWN)
  - Mids (bins 6..15): launches crisp electric-cyan streaks racing all the way to the apex
  - Treble / Hi-Hats (bins 18..31): crackles as white-ice Tesla lightning arcs specifically
    inside the 3-rib diamond crown (CROWN..1.0)!
*/

var CROWN = 60 / 106 // ~0.566: exact boundary between 6-rib lower body & 3-rib diamond crown

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.6
var speed = 0.55
var crownLightning = 0.7

export function sliderSensitivity(v) { sensitivity = v }
export function sliderSpeed(v) { speed = 0.2 + v * 0.8 }
export function sliderCrownLightning(v) { crownLightning = v }

// Independent self-normalizing rolling averages per frequency band
var bassAvg = 0.0005
var midAvg = 0.0005
var trebAvg = 0.0005
var engAvg = 0.002

var bassCD = 0
var midCD = 0
var trebCD = 0

var MAX_PARTS = 16
var pActive = array(MAX_PARTS)
var pPos = array(MAX_PARTS)
var pVel = array(MAX_PARTS)
var pHue = array(MAX_PARTS)
var pSize = array(MAX_PARTS)
var pMaxH = array(MAX_PARTS)

var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixW = array(pixelCount)

var boltCenter = 0.78
var boltWidth = 0.14
var boltFlash = 0
var basePulse = 0

for (var i = 0; i < MAX_PARTS; i++) pActive[i] = 0

function spawnParticle(isMid, power) {
  for (var i = 0; i < MAX_PARTS; i++) {
    if (pActive[i] == 0) {
      pActive[i] = 1
      pPos[i] = 0.0
      if (isMid == 0) {
        // Bass orb: bold glowing magenta/gold rising up all 6 lower ribs
        pVel[i] = (0.55 + speed * 1.0) * (0.8 + power * 0.45)
        pHue[i] = (random(1) < 0.6) ? (0.89 + random(0.05)) : (0.06 + random(0.05))
        pSize[i] = 0.085
        pMaxH[i] = CROWN + 0.18
      } else {
        // Mid streak: fast electric cyan shooting all the way to the apex tip
        pVel[i] = (0.95 + speed * 1.7) * (0.8 + power * 0.45)
        pHue[i] = 0.50 + random(0.09)
        pSize[i] = 0.045
        pMaxH[i] = 1.06
      }
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  bassCD = max(0, bassCD - dt)
  midCD = max(0, midCD - dt)
  trebCD = max(0, trebCD - dt)
  boltFlash = max(0, boltFlash - dt * 7.5)
  basePulse = max(0, basePulse - dt * 4.0)

  // Smooth glowing trail decay
  var decay = pow(0.04, dt * 2.6)
  var wDecay = pow(0.01, dt * 4.0)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixW[p] *= wDecay
  }

  // Sum frequency bands (NOT divided down to tiny 16.16 fixed-point numbers!)
  var bassSum = 0
  var midSum = 0
  var trebSum = 0
  var engRaw = 0

  if (light != -1) {
    for (var b = 0; b < 5; b++) bassSum += frequencyData[b]
    for (var m = 6; m < 16; m++) midSum += frequencyData[m]
    for (var t = 18; t < 32; t++) trebSum += frequencyData[t]
    engRaw = energyAverage
  } else {
    var d = time(0.03)
    bassSum = pow(wave(d), 6) * 0.04
    midSum = pow(wave(d * 2 + 0.3), 6) * 0.03
    trebSum = pow(wave(d * 4 + 0.1), 8) * 0.03
    engRaw = (bassSum + midSum + trebSum) * 0.35
  }

  // Sensitivity maps trigger ratio: 0 = only huge hits (1.85x), 1 = hair-trigger (1.15x)
  var ratioThresh = mix(1.85, 1.14, sensitivity)
  // Tiny absolute floor so dead silence doesn't false-trigger on 1-bit quantization noise
  var minFloor = mix(0.0012, 0.00015, sensitivity)

  // Self-normalizing per-band ratios (100% independent of overall volume!)
  var bassRatio = bassSum / max(bassAvg, minFloor)
  var midRatio = midSum / max(midAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor)

  // 1. Sub-bass kick -> launch glowing magenta/gold orb up the 6-rib body
  if (bassRatio > ratioThresh && bassSum > minFloor && bassCD <= 0) {
    var bp = clamp((bassRatio - 1.0) * 1.1, 0.45, 1.0)
    spawnParticle(0, bp)
    basePulse = min(1, basePulse + bp * 0.85)
    bassCD = 0.10
  }

  // 2. Mids / vocals / synths -> launch crisp electric cyan streak to the apex
  if (midRatio > ratioThresh && midSum > minFloor && midCD <= 0) {
    var mp = clamp((midRatio - 1.0) * 1.1, 0.45, 1.0)
    spawnParticle(1, mp)
    midCD = 0.085
  }

  // 3. Treble / hi-hats -> crackle electric white-ice Tesla arc inside the 3-rib crown
  if (trebRatio > ratioThresh && trebSum > minFloor && crownLightning > 0.05 && trebCD <= 0) {
    boltCenter = CROWN + 0.06 + random(1.0 - CROWN - 0.1)
    boltWidth = 0.08 + random(0.16)
    boltFlash = clamp((trebRatio - 0.9) * crownLightning, 0.45, 1.0)
    trebCD = 0.085
  }

  // Update each band's own rolling average (~0.4s time constant)
  var alpha = clamp(dt * 2.5, 0.015, 0.25)
  bassAvg = mix(bassAvg, bassSum, alpha)
  midAvg = mix(midAvg, midSum, alpha)
  trebAvg = mix(trebAvg, trebSum, alpha)
  engAvg = mix(engAvg, engRaw, alpha)

  // Advance fountain particles & paint glowing orbs/streaks
  for (var i = 0; i < MAX_PARTS; i++) {
    if (pActive[i] == 1) {
      var prevP = pPos[i]
      pPos[i] += pVel[i] * dt
      if (pPos[i] > pMaxH[i]) {
        pActive[i] = 0
      } else {
        var fadeOut = clamp((pMaxH[i] - pPos[i]) * 5, 0, 1)
        var r = pSize[i]
        var sIdx = clamp(floor((min(prevP, pPos[i]) - r) * pixelCount), 0, pixelCount - 1)
        var eIdx = clamp(ceil((max(prevP, pPos[i]) + r) * pixelCount), 0, pixelCount - 1)
        for (var k = sIdx; k <= eIdx; k++) {
          var kp = k / pixelCount
          var d = abs(kp - pPos[i]) / r
          if (d < 1) {
            var shape = pow(1 - d, 1.5) * fadeOut
            if (shape > pixV[k]) {
              pixV[k] = shape
              pixH[k] = pHue[i]
              pixW[k] = max(pixW[k], pow(shape, 2.2) * 0.8)
            }
          }
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Subtle glowing pedestal ember that pulses on bass launches
  var baseGlow = (pct < 0.09) ? pow(1 - pct / 0.09, 2) * (0.08 + basePulse * 0.7) : 0

  // Crown Tesla lightning arcs (strictly above CROWN = 60/106)
  var boltV = 0
  if (pct >= CROWN && boltFlash > 0.02) {
    var dist = abs(pct - boltCenter)
    if (dist < boltWidth) {
      var crackle = 0.45 + 0.55 * wave(pct * 38 + boltFlash * 7)
      boltV = pow(1 - dist / boltWidth, 1.3) * boltFlash * crackle
    }
  }

  var pv = pixV[index]
  if (boltV >= pv && boltV > baseGlow) {
    hsv(0.56, clamp(0.6 - boltV * 0.6, 0, 1), pow(clamp(boltV, 0, 1), 1.25))
  } else if (pv > baseGlow) {
    hsv(pixH[index], clamp(1 - pixW[index] * 0.85, 0, 1), pow(clamp(pv, 0, 1), 1.5))
  } else if (baseGlow > 0.01) {
    hsv(0.89, 0.9, baseGlow)
  } else {
    hsv(0, 0, 0)
  }
}
