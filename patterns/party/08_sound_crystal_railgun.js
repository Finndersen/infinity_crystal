/*
  08 - Sound: Crystal Railgun (Geometry-Aware Musical Railgun) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Scale-free musical + geometry-aware railgun:
  - Bass kicks fire heavy magenta/gold railgun bolts up the 6-rib lower barrel (0..75cm)
  - Spectral flux (musical dynamism / snares / synths) fires electric cyan/violet bolts
    and boosts bolt speed during busy sections regardless of overall volume
  - Crossing the 75cm crown collar triggers a bright muzzle-ring flash and supercharges
    the bolt into a white-hot plasma lance through the top 31cm diamond crown (75..106cm)
  - Treble / hi-hat hits fire rapid icy micro-tracers inside the top 31cm crown
  - Apex impact shatters into glittering sparks cascading back down!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var light = -1

var sensitivity = 0.55
var boltSpeed = 0.45
var trailDecay = 0.55
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderBoltSpeed(v) { boltSpeed = v }
export function sliderTrailDecay(v) { trailDecay = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free per-band baselines + spectral flux tracker
var bassAvg = 0.003
var trebAvg = 0.002
var fluxAvg = 0.15
var prevBins = array(32)
var smoothFlux = 0

var bassCD = 0
var fluxCD = 0
var trebCD = 0

var muzzleFlash = 0
var muzzleHue = 0.55
var apexFlash = 0
var apexHue = 0.9

var MAX_BOLTS = 10
var bActive = array(MAX_BOLTS)
var bPos = array(MAX_BOLTS)
var bVel = array(MAX_BOLTS)
var bHue = array(MAX_BOLTS)
var bSuper = array(MAX_BOLTS) // 0 = lower barrel, 1 = supercharged in crown

var MAX_EMBERS = 14
var eActive = array(MAX_EMBERS)
var ePos = array(MAX_EMBERS)
var eVel = array(MAX_EMBERS)
var eHue = array(MAX_EMBERS)
var eLife = array(MAX_EMBERS)

var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixWhite = array(pixelCount)

for (var i = 0; i < MAX_BOLTS; i++) bActive[i] = 0
for (var j = 0; j < MAX_EMBERS; j++) eActive[j] = 0
for (var b = 0; b < 32; b++) prevBins[b] = 0

function fireBolt(startPos, hue, power, isCrownTracer) {
  for (var i = 0; i < MAX_BOLTS; i++) {
    if (bActive[i] == 0) {
      bActive[i] = 1
      bPos[i] = startPos
      var dynBoost = 1.0 + smoothFlux * 0.35
      bVel[i] = (0.32 + boltSpeed * 2.35) * (0.8 + power * 0.35) * dynBoost
      bHue[i] = mod(hue, 1)
      bSuper[i] = isCrownTracer ? 1 : 0
      return
    }
  }
}

function shatterAtApex(baseHue) {
  apexFlash = 1.0
  apexHue = baseHue
  var spawned = 0
  for (var j = 0; j < MAX_EMBERS; j++) {
    if (eActive[j] == 0 && spawned < 4) {
      eActive[j] = 1
      ePos[j] = 0.99
      eVel[j] = -(0.18 + random(0.55))
      eHue[j] = mod(baseHue + (random(1) - 0.5) * 0.14, 1)
      eLife[j] = 0.55 + random(0.45)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.014, 1)
  bassCD = max(0, bassCD - dt)
  fluxCD = max(0, fluxCD - dt)
  trebCD = max(0, trebCD - dt)
  muzzleFlash = max(0, muzzleFlash - dt * 6.5)
  apexFlash = max(0, apexFlash - dt * 6.0)

  var fadeRate = mix(9.5, 2.4, trailDecay)
  var decay = pow(0.05, dt * fadeRate * 0.5)
  var wDecay = pow(0.01, dt * 4.0)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixWhite[p] *= wDecay
  }

  // Raw per-band sums + normalized spectral flux across all 32 bins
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
    engRaw = 0.03
    bassSum = pow(wave(time(0.022)), 7) * 0.05
    trebSum = pow(wave(time(0.015) + 0.5), 7) * 0.03
    totalSpec = bassSum + trebSum + 0.01
    posFlux = bassSum * 0.7
  }

  var hasAudio = (engRaw > 0.0005 || totalSpec > 0.0008) ? 1 : 0
  var normFlux = (totalSpec > 0.0008) ? clamp(posFlux / totalSpec, 0, 1.5) : 0
  smoothFlux = mix(smoothFlux, clamp(normFlux * 1.4, 0, 1), clamp(dt * 4.0, 0.02, 0.35))

  var ratioThresh = mix(1.85, 1.18, sensitivity)
  var minFloor = mix(0.0025, 0.0004, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor * 0.7)
  var fluxRatio = normFlux / max(fluxAvg, 0.08)

  // 1. BASS KICK -> heavy railgun round from base
  if (hasAudio && bassSum > minFloor && bassRatio > ratioThresh && bassCD <= 0) {
    var bHueVal = 0.92 + paletteDrift + (random(1) - 0.5) * 0.12
    fireBolt(0.0, bHueVal, clamp((bassRatio - 1.0) * 0.7 + 0.55, 0.5, 1.0), 0)
    bassCD = 0.12
  }

  // 2. SPECTRAL FLUX (snares / synths / drops) -> contrasting bolt from base
  if (hasAudio && totalSpec > minFloor * 1.5 && fluxRatio > ratioThresh * 1.08 && normFlux > 0.16 && fluxCD <= 0) {
    var fHueVal = 0.56 + paletteDrift + random(0.18)
    fireBolt(0.0, fHueVal, clamp(normFlux * 1.1, 0.45, 1.0), 0)
    fluxCD = 0.13
  }

  // 3. TREBLE / HI-HAT -> rapid icy crown micro-tracer starting at the 75cm crown collar
  if (hasAudio && trebSum > minFloor * 0.65 && trebRatio > ratioThresh * 1.05 && trebCD <= 0) {
    fireBolt(CROWN, 0.50 + paletteDrift + random(0.06), 0.7, 1)
    trebCD = 0.09
  }

  var avgRate = clamp(dt * 2.2, 0.015, 0.2)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)
  fluxAvg = mix(fluxAvg, max(normFlux, 0.08), avgRate)

  // Advance bolts & trigger crown muzzle-ring supercharge at 75cm
  for (var i = 0; i < MAX_BOLTS; i++) {
    if (bActive[i] == 1) {
      var prevP = bPos[i]
      bPos[i] += bVel[i] * dt

      // Crossing the 75cm crown collar supercharges the bolt!
      if (bSuper[i] == 0 && prevP < CROWN && bPos[i] >= CROWN) {
        bSuper[i] = 1
        bVel[i] *= 1.35
        muzzleFlash = 1.0
        muzzleHue = bHue[i]
      }

      var i0 = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(min(1, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
      var wAmt = bSuper[i] ? 0.98 : 0.72
      for (var k = i0; k <= i1; k++) {
        pixV[k] = 1.0
        pixH[k] = bHue[i]
        pixWhite[k] = max(pixWhite[k], wAmt)
      }

      if (bPos[i] >= 1.0) {
        bActive[i] = 0
        shatterAtApex(bHue[i])
      }
    }
  }

  // Advance apex shatter sparks (high air drag so they glitter mostly inside the crown)
  var drag = pow(0.18, dt)
  for (var j = 0; j < MAX_EMBERS; j++) {
    if (eActive[j] == 1) {
      eVel[j] = eVel[j] * drag - 0.16 * dt
      ePos[j] += eVel[j] * dt
      eLife[j] -= dt * 1.15

      if (ePos[j] < 0 || eLife[j] <= 0) {
        eActive[j] = 0
      } else {
        var eIdx = clamp(floor(ePos[j] * (pixelCount - 1)), 0, pixelCount - 1)
        var ev = clamp(eLife[j], 0, 1)
        if (ev > pixV[eIdx]) {
          pixV[eIdx] = ev
          pixH[eIdx] = eHue[j]
          pixWhite[eIdx] = max(pixWhite[eIdx], ev * 0.6)
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var v = pixV[index]
  var h = pixH[index]
  var w = pixWhite[index]

  // Crisp muzzle-ring flash right at the 75cm crown collar
  if (muzzleFlash > 0.02) {
    var dM = abs(pct - CROWN)
    if (dM < 0.045) {
      var mv = pow(1 - dM / 0.045, 2.0) * muzzleFlash
      if (mv > v) { v = mv; h = muzzleHue }
      w = max(w, mv * 0.9)
    }
  }

  // Apex impact jewel glint
  if (apexFlash > 0.02 && pct > 0.92) {
    var av = pow((pct - 0.92) / 0.08, 1.5) * apexFlash
    if (av > v) { v = av; h = apexHue }
    w = max(w, av * 0.95)
  }

  if (v < 0.008) {
    hsv(0, 0, 0)
    return
  }
  var sat = clamp(1.0 - w * 0.88, 0.05, 1)
  hsv(h, sat, pow(clamp(v, 0, 1), 1.45))
}
