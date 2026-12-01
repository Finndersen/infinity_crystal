/*
  08 - Sound: Crystal Railgun (Turbo Pew-Pew) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Inspired by Sound - pew-pew-pew! & Sparks - centre. Audio transients fire
  high-velocity neon laser bolts up the seams from the base; when a bolt slams
  into the apex tip, it ricochets and shatters into cascading cyan/gold/white
  sparks raining back down through the mirrors!
*/

var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var maxFrequencyMagnitude = 0
export var light = -1

var sensitivity = 0.55
var boltSpeed = 0.6
var trailDecay = 0.55

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderBoltSpeed(v) { boltSpeed = 0.2 + v * 0.8 }
export function sliderTrailDecay(v) { trailDecay = 0.15 + v * 0.85 }

// Noise-gated PI AGC + unclamped relative-peak transient detector
var agcI = 45
var gain = 45
var avgEng = 0.08
var engAvg = 0.05
var fireCooldown = 0

var MAX_BOLTS = 10
var bActive = array(MAX_BOLTS)
var bPos = array(MAX_BOLTS)
var bVel = array(MAX_BOLTS)
var bHue = array(MAX_BOLTS)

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

function fireBolt(hue, power) {
  for (var i = 0; i < MAX_BOLTS; i++) {
    if (bActive[i] == 0) {
      bActive[i] = 1
      bPos[i] = 0.0
      bVel[i] = (1.1 + boltSpeed * 2.4) * (0.8 + power * 0.45)
      bHue[i] = hue
      return
    }
  }
}

function shatterAtApex(baseHue) {
  var spawned = 0
  for (var j = 0; j < MAX_EMBERS; j++) {
    if (eActive[j] == 0 && spawned < 3) {
      eActive[j] = 1
      ePos[j] = 0.99
      eVel[j] = -(0.25 + random(0.75))
      eHue[j] = mod(baseHue + (random(1) - 0.5) * 0.18, 1)
      eLife[j] = 0.7 + random(0.5)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  fireCooldown = max(0, fireCooldown - dt)

  var fadeRate = mix(9.0, 2.2, trailDecay)
  var decay = pow(0.05, dt * fadeRate * 0.5)
  var wDecay = pow(0.01, dt * 3.5)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixWhite[p] *= wDecay
  }

  var engRaw = 0
  var domFreq = 0
  if (light != -1) {
    engRaw = energyAverage
    domFreq = maxFrequency
  } else {
    var d = time(0.02)
    engRaw = pow(wave(d), 7) * 0.05
    domFreq = 200 + wave(time(0.1)) * 2000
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

  // Fire laser bolt on sharp unclamped transient
  if (engVal > engAvg * 1.22 + 0.035 && engVal > 0.06 && fireCooldown <= 0) {
    var pitchNorm = clamp(log2(max(domFreq, 40) / 40) / 8, 0, 1)
    var h = mod(mix(0.88, 0.50, pitchNorm) + random(0.06), 1)
    fireBolt(h, clamp(engVal, 0.45, 1.0))
    fireCooldown = 0.08
  }
  engAvg = mix(engAvg, engVal, clamp(dt * 3.0, 0.02, 0.25))

  for (var i = 0; i < MAX_BOLTS; i++) {
    if (bActive[i] == 1) {
      var prevP = bPos[i]
      bPos[i] += bVel[i] * dt

      var i0 = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(min(1, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = i0; k <= i1; k++) {
        pixV[k] = 1.0
        pixH[k] = bHue[i]
        pixWhite[k] = 0.95
      }

      if (bPos[i] >= 1.0) {
        bActive[i] = 0
        shatterAtApex(bHue[i])
      }
    }
  }

  for (var j = 0; j < MAX_EMBERS; j++) {
    if (eActive[j] == 1) {
      eVel[j] -= 0.75 * dt
      ePos[j] += eVel[j] * dt
      eLife[j] -= dt * 0.9

      if (ePos[j] < 0 || eLife[j] <= 0) {
        eActive[j] = 0
      } else {
        var eIdx = clamp(floor(ePos[j] * (pixelCount - 1)), 0, pixelCount - 1)
        var ev = clamp(eLife[j], 0, 1)
        if (ev > pixV[eIdx]) {
          pixV[eIdx] = ev
          pixH[eIdx] = eHue[j]
          pixWhite[eIdx] = max(pixWhite[eIdx], ev * 0.55)
        }
      }
    }
  }
}

export function render(index) {
  var v = pixV[index]
  if (v < 0.008) {
    hsv(0, 0, 0)
    return
  }
  var sat = clamp(1.0 - pixWhite[index] * 0.85, 0, 1)
  hsv(pixH[index], sat, pow(clamp(v, 0, 1), 1.6))
}
