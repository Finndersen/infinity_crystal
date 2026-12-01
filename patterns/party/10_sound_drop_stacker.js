/*
  10 - Sound: Drop Stacker [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Sound-reactive evolution of Stacker: beats drop glowing crystal blocks from the
  apex (1.0) that accelerate downward and slam onto the growing stack rising from
  the base (0.0). When the stack climbs to the diamond apex—or a huge bass drop
  hits—the whole crystal flashes white-hot and shatters back into sparks!
*/

var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var blockSize = 0.075
var dropSpeed = 0.6

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderBlockSize(v) { blockSize = 0.04 + v * 0.08 }
export function sliderDropSpeed(v) { dropSpeed = 0.25 + v * 0.75 }

// Noise-gated PI AGC + unclamped relative-peak kick detector (tuned for enclosed-base mic)
var agcI = 45
var gain = 45
var avgEng = 0.08
var bassAvg = 0.05
var beatCooldown = 0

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

function triggerShatter() {
  shatterTimer = 0.95
  fallActive = 0
}

function spawnBlock() {
  fallActive = 1
  fallPos = 1.0
  fallVel = 0.8 + dropSpeed * 1.6
  fallHue = mod(0.52 + blockCount * 0.085, 1)
  blockCount++
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  beatCooldown = max(0, beatCooldown - dt)
  slamFlash = max(0, slamFlash - dt * 5.0)

  var bassRaw = 0
  var engRaw = 0
  if (light != -1) {
    bassRaw = (frequencyData[0] + frequencyData[1] + frequencyData[2] + frequencyData[3]) * 0.25
    engRaw = energyAverage
  } else {
    var d = time(0.025)
    bassRaw = pow(wave(d), 7) * 0.05
    engRaw = bassRaw
  }

  var cleanEng = max(0, engRaw - NOISE_FLOOR)
  var cleanBass = max(0, bassRaw - NOISE_FLOOR * 0.8)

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
  var bassVal = cleanBass * scale * 1.45
  avgEng = mix(avgEng, clamp(engVal, 0, 1.5), clamp(dt * 2.5, 0.01, 0.3))

  if (shatterTimer > 0) {
    shatterTimer -= dt
    var decay = pow(0.02, dt * 1.8)
    for (var p = 0; p < pixelCount; p++) {
      stackV[p] *= decay
      if (shatterTimer > 0.5 && random(1) < 0.08) {
        stackV[p] = min(1, stackV[p] + 0.5)
      }
    }
    if (shatterTimer <= 0) {
      stackHeight = 0
      blockCount = 0
      for (var q = 0; q < pixelCount; q++) stackV[q] = 0
    }
    return
  }

  // Unclamped relative-peak beat detector
  if (bassVal > bassAvg * 1.22 + 0.04 && bassVal > 0.06 && beatCooldown <= 0) {
    if (stackHeight > 0.72 && bassVal > bassAvg * 1.9 + 0.3) {
      triggerShatter()
    } else if (fallActive == 0) {
      spawnBlock()
    } else {
      fallVel += 2.2
    }
    beatCooldown = 0.14
  }
  bassAvg = mix(bassAvg, bassVal, clamp(dt * 2.8, 0.02, 0.25))

  var topIdx = floor(stackHeight * pixelCount)
  var engClamped = clamp(engVal, 0, 1.0)
  for (var i = 0; i < topIdx && i < pixelCount; i++) {
    stackV[i] = clamp(0.42 + engClamped * 0.55, 0.25, 1.0)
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
    var flash = clamp((shatterTimer - 0.65) / 0.3, 0, 1)
    var sv = clamp(stackV[index] + flash, 0, 1)
    hsv(stackH[index], clamp(1 - flash * 0.95, 0, 1), pow(sv, 1.6))
    return
  }

  if (fallActive == 1 && pct >= fallPos && pct <= fallPos + blockSize) {
    var u = (pct - fallPos) / blockSize
    var env = sin(u * PI)
    var sat = clamp(1 - pow(env, 2) * 0.65, 0, 1)
    hsv(fallHue, sat, pow(clamp(0.45 + env * 0.55, 0, 1), 1.4))
    return
  }

  if (pct < stackHeight) {
    var seam = abs(mod(pct, blockSize) / blockSize - 0.5) * 2
    var notch = 1 - pow(seam, 6) * 0.55
    var impact = (slamFlash > 0.01) ? clamp(1 - abs(pct - slamPos) * 14, 0, 1) * slamFlash : 0
    var v = clamp(stackV[index] * notch + impact * 0.85, 0, 1)
    var s = clamp(0.95 - impact * 0.9, 0, 1)
    hsv(stackH[index], s, pow(v, 1.5))
    return
  }

  if (pct > 0.94) {
    var tip = (pct - 0.94) / 0.06
    hsv(fallHue, 0.5, pow(tip, 2) * 0.25)
  } else {
    hsv(0, 0, 0)
  }
}
