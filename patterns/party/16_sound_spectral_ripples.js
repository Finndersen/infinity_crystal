/*
  16 - Sound: Spectral Ripples (Pitch-to-Height Visualizer) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Paints live melodies, basslines, and synths directly onto the crystal's height:
  computes the live spectral centroid (dominant frequency pitch) each frame and
  emits glowing, expanding neon rings from the matching height (low notes near
  the pedestal -> high notes in the diamond crown), leaving hypnotic ripples
  that drift outward into dark mirror space.
*/

var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var light = -1

var sensitivity = 0.55
var rippleSpeed = 0.5
var trailFade = 0.6

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderRippleSpeed(v) { rippleSpeed = 0.2 + v * 0.8 }
export function sliderTrailFade(v) { trailFade = v }

// Noise-gated auto-AGC
var agcI = 45
var gain = 45
var avgEng = 0.08
var engAvg = 0.05
var emitCD = 0

var MAX_RINGS = 10
var rActive = array(MAX_RINGS)
var rOrigin = array(MAX_RINGS)
var rDist = array(MAX_RINGS)
var rLife = array(MAX_RINGS)
var rHue = array(MAX_RINGS)

for (var r = 0; r < MAX_RINGS; r++) rActive[r] = 0

var smoothPitch = 0.35
var smoothAmp = 0

function emitRing(origin, hue, strength) {
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 0) {
      rActive[r] = 1
      rOrigin[r] = origin
      rDist[r] = 0.0
      rLife[r] = clamp(strength, 0.55, 1.0)
      rHue[r] = hue
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  emitCD = max(0, emitCD - dt)

  var engRaw = 0
  var weightedSum = 0
  var totalWeight = 0

  if (light != -1) {
    engRaw = energyAverage
    for (var b = 0; b < 32; b++) {
      var m = max(0, frequencyData[b] - NOISE_FLOOR * 0.5)
      // Slight treble weighting so vocals/synths balance nicely against heavy sub-bass
      var w = m * (1.0 + (b / 31) * 1.4)
      weightedSum += w * (b / 31)
      totalWeight += w
    }
  } else {
    var d = time(0.06)
    engRaw = 0.015 + pow(wave(d * 2), 5) * 0.035
    weightedSum = wave(d)
    totalWeight = 1.0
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

  // Compute live spectral centroid (0 = deep bass at base, 1 = bright treble at apex)
  if (totalWeight > 0.0005) {
    var targetPitch = clamp(weightedSum / totalWeight, 0.04, 0.96)
    smoothPitch = mix(smoothPitch, targetPitch, clamp(dt * 12, 0.05, 0.55))
  }

  var ampTarget = clamp(engVal * 1.1, 0, 1.0)
  smoothAmp = (ampTarget > smoothAmp)
    ? mix(smoothAmp, ampTarget, 0.55)
    : mix(smoothAmp, ampTarget, clamp(dt * 6, 0.02, 0.45))

  // Emit expanding bioluminescent ripple from the live pitch height on transients
  if (engVal > engAvg * 1.2 + 0.035 && engVal > 0.055 && emitCD <= 0) {
    var h = mod(mix(0.92, 0.48, smoothPitch), 1)
    emitRing(smoothPitch, h, clamp(0.55 + engVal * 0.5, 0.55, 1.0))
    emitCD = 0.095
  }
  engAvg = mix(engAvg, engVal, clamp(dt * 3.0, 0.02, 0.25))

  // Advance ripples outward
  var spd = 0.25 + rippleSpeed * 0.85
  var drain = mix(2.4, 0.55, trailFade)
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      rDist[r] += spd * dt
      rLife[r] -= drain * dt
      if (rLife[r] <= 0 || rDist[r] > 1.1) {
        rActive[r] = 0
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Glowing live pitch cursor floating smoothly up and down with the music's pitch
  var cursorD = abs(pct - smoothPitch)
  var cursorV = (cursorD < 0.055) ? pow(1 - cursorD / 0.055, 2.0) * smoothAmp : 0
  var cursorH = mod(mix(0.92, 0.48, smoothPitch), 1)

  // Sum expanding pitch ripples
  var ringV = 0
  var ringH = cursorH
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      var d = abs(pct - rOrigin[r])
      var edgeDist = abs(d - rDist[r])
      if (edgeDist < 0.045) {
        var v = pow(1 - edgeDist / 0.045, 2.0) * rLife[r]
        if (v > ringV) ringH = rHue[r]
        ringV = min(1, ringV + v)
      }
    }
  }

  var totalV = clamp(max(cursorV, ringV), 0, 1)
  if (totalV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  var outH = (cursorV >= ringV) ? cursorH : ringH
  var sat = clamp(1.0 - pow(cursorV, 2) * 0.85 - pow(ringV, 3) * 0.45, 0.06, 1)
  hsv(outH, sat, pow(totalV, 1.5))
}
