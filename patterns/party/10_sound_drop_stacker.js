/*
  10 - Sound: Drop Stacker (Crown Overcharge Stacker) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Geometry-aware, scale-free musical stacker:
  - Bass kicks & spectral flux spikes (snares/synths) drop glowing crystal blocks
    from the apex (1.0) that slam onto the growing stack rising from the base (0.0)
  - Treble / hi-hats sparkle along the top rim of the stack
  - Once the stack crosses the 75cm crown collar (top 31cm / 50 LEDs), the diamond
    crown enters an electric OVERCHARGE state pulsing with white-hot energy
  - Hitting the apex (or a huge bass drop in overcharge) shatters the whole crystal!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var blockSize = 0.07
var dropSpeed = 0.6
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderBlockSize(v) { blockSize = 0.04 + v * 0.08 }
export function sliderDropSpeed(v) { dropSpeed = 0.25 + v * 0.75 }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free per-band + spectral flux baselines
var bassAvg = 0.003
var trebAvg = 0.002
var fluxAvg = 0.15
var prevBins = array(32)
var smoothFlux = 0
var trebSpark = 0
var beatCooldown = 0
var overchargePhase = 0

var stackHeight = 0.0
var fallActive = 0
var fallPos = 1.0
var fallVel = 0.0
var fallHue = 0.55
var blockCount = 0

var shatterTimer = 0
var slamFlash = 0
var slamPos = 0

var stackH = array(pixelCount)
var stackV = array(pixelCount)

for (var p = 0; p < pixelCount; p++) {
  stackH[p] = 0.6
  stackV[p] = 0
}
for (var b = 0; b < 32; b++) prevBins[b] = 0

function triggerShatter() {
  shatterTimer = 0.95
  fallActive = 0
}

function spawnBlock(isFluxDrop) {
  fallActive = 1
  fallPos = 1.0
  fallVel = (0.85 + dropSpeed * 1.65) * (1.0 + smoothFlux * 0.35)
  fallHue = isFluxDrop
    ? mod(0.50 + paletteDrift + blockCount * 0.09, 1) // contrasting melodic/snare drops
    : mod(0.92 + paletteDrift + blockCount * 0.08, 1) // warm bass drops
  blockCount++
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.014, 1)
  beatCooldown = max(0, beatCooldown - dt)
  slamFlash = max(0, slamFlash - dt * 5.0)
  trebSpark = max(0, trebSpark - dt * 6.0)
  overchargePhase = mod(overchargePhase + dt * 4.5, 1)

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
    bassSum = pow(wave(time(0.025)), 7) * 0.05
    trebSum = pow(wave(time(0.018) + 0.4), 7) * 0.03
    totalSpec = bassSum + trebSum + 0.01
    posFlux = bassSum * 0.65
  }

  var hasAudio = (engRaw > 0.0005 || totalSpec > 0.0008) ? 1 : 0
  var normFlux = (totalSpec > 0.0008) ? clamp(posFlux / totalSpec, 0, 1.5) : 0
  smoothFlux = mix(smoothFlux, clamp(normFlux * 1.4, 0, 1), clamp(dt * 4.0, 0.02, 0.35))

  var ratioThresh = mix(1.85, 1.18, sensitivity)
  var minFloor = mix(0.0025, 0.0004, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor * 0.7)
  var fluxRatio = normFlux / max(fluxAvg, 0.08)

  if (hasAudio && trebSum > minFloor * 0.65 && trebRatio > ratioThresh) {
    trebSpark = 1.0
  }

  var avgRate = clamp(dt * 2.2, 0.015, 0.2)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)
  fluxAvg = mix(fluxAvg, max(normFlux, 0.08), avgRate)

  if (shatterTimer > 0) {
    shatterTimer -= dt
    var decay = pow(0.02, dt * 1.9)
    for (var p = 0; p < pixelCount; p++) {
      stackV[p] *= decay
      if (shatterTimer > 0.45 && random(1) < 0.09) {
        stackV[p] = min(1, stackV[p] + 0.55)
      }
    }
    if (shatterTimer <= 0) {
      stackHeight = 0
      blockCount = 0
      for (var q = 0; q < pixelCount; q++) stackV[q] = 0
    }
    return
  }

  // Trigger block drop on scale-free bass kick OR sharp spectral flux hit
  var isBassHit = (hasAudio && bassSum > minFloor && bassRatio > ratioThresh)
  var isFluxHit = (hasAudio && totalSpec > minFloor * 1.5 && fluxRatio > ratioThresh * 1.12 && normFlux > 0.18)

  if ((isBassHit || isFluxHit) && beatCooldown <= 0) {
    if (stackHeight >= CROWN && isBassHit && bassRatio > ratioThresh * 1.45) {
      // Massive bass drop while in the 31cm crown overcharge zone -> shatter!
      triggerShatter()
    } else if (fallActive == 0) {
      spawnBlock(!isBassHit)
    } else {
      fallVel += 2.1
    }
    beatCooldown = 0.14
  }

  var topIdx = floor(stackHeight * pixelCount)
  var pulseBoost = clamp(smoothFlux * 0.55 + (isBassHit ? 0.35 : 0), 0, 0.65)
  for (var i = 0; i < topIdx && i < pixelCount; i++) {
    stackV[i] = clamp(0.38 + pulseBoost, 0.28, 1.0)
  }

  if (fallActive == 1) {
    fallVel += (1.5 + dropSpeed * 2.5) * dt
    fallPos -= fallVel * dt

    if (fallPos <= stackHeight) {
      var newTop = min(1.0, stackHeight + blockSize)
      var iStart = clamp(floor(stackHeight * pixelCount), 0, pixelCount - 1)
      var iEnd = clamp(ceil(newTop * pixelCount), 0, pixelCount - 1)
      for (var k = iStart; k <= iEnd; k++) {
        stackH[k] = fallHue
        stackV[k] = 1.0
      }
      slamPos = stackHeight
      slamFlash = 1.0
      stackHeight = newTop
      fallActive = 0

      if (stackHeight >= 0.96) {
        triggerShatter()
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  if (shatterTimer > 0) {
    var flash = clamp((shatterTimer - 0.62) / 0.33, 0, 1)
    var crownBoost = (pct >= CROWN) ? 0.25 : 0
    var sv = clamp(stackV[index] + flash + crownBoost * flash, 0, 1)
    hsv(stackH[index], clamp(1 - flash * 0.95, 0, 1), pow(sv, 1.55))
    return
  }

  // Falling block
  if (fallActive == 1 && pct >= fallPos && pct <= fallPos + blockSize) {
    var u = (pct - fallPos) / blockSize
    var env = sin(u * PI)
    hsv(fallHue, clamp(0.88 - env * 0.55, 0.12, 1), pow(clamp(env, 0, 1), 1.2))
    return
  }

  // Slam impact ring
  if (slamFlash > 0.02) {
    var ds = abs(pct - slamPos)
    if (ds < 0.045) {
      var fv = pow(1 - ds / 0.045, 1.8) * slamFlash
      hsv(fallHue, 0.12, pow(fv, 1.3))
      return
    }
  }

  // Crown Overcharge warning shimmer once stack crosses 75cm into the top 31cm diamond!
  if (stackHeight >= CROWN && pct >= CROWN) {
    var inStack = (pct <= stackHeight)
    var overPulse = 0.55 + 0.45 * wave(overchargePhase + pct * 3.0)
    if (inStack) {
      var oh = mod(stackH[index] + overPulse * 0.08, 1)
      hsv(oh, clamp(0.75 - overPulse * 0.45, 0.15, 1), pow(clamp(stackV[index] * (0.85 + overPulse * 0.35), 0, 1), 1.35))
      return
    } else {
      // Faint electric crown preview veins crackling above the stack toward the apex
      var vein = pow(wave(pct * 10 - overchargePhase * 2), 6) * 0.28
      if (vein > 0.02) {
        hsv(0.54, 0.4, vein)
        return
      }
    }
  }

  // Treble diamond sparkle right at the top rim of the stack
  if (trebSpark > 0.05 && stackHeight > 0.02) {
    var dRim = abs(pct - stackHeight)
    if (dRim < 0.025) {
      hsv(0.52, 0.15, pow(1 - dRim / 0.025, 1.5) * trebSpark)
      return
    }
  }

  // Stacked blocks below stackHeight
  if (pct <= stackHeight && stackV[index] > 0.01) {
    hsv(stackH[index], 0.92, pow(clamp(stackV[index], 0, 1), 1.5))
    return
  }

  hsv(0, 0, 0)
}
