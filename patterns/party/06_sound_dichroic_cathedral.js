/*
  06 - Sound: Dichroic Laser Cathedral [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Alternating hot-magenta & electric-cyan laser columns racing upward along the
  crystal seams. Bass surges vertical velocity and floods the 6-rib lower body;
  kick transients flash white-hot specular cores; treble peaks ignite electric
  cyan-white refraction inside the 3-rib diamond crown (> 60/106).
*/

var CROWN = 60 / 106
var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var maxFrequencyMagnitude = 0
export var light = -1

var sensitivity = 0.55
var segDensity = 0.5
var hueShift = 0.0 // 0 = Classic Dichroic Magenta + Cyan
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderSegmentDensity(v) { segDensity = 0.15 + v * 0.85 }
export function sliderHueShift(v) { hueShift = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Noise-gated PI AGC + relative-peak beat detector (tuned for enclosed-base mic)
var agcI = 45
var gain = 45
var avgEng = 0.08
var bassAvg = 0.05

var bassSmooth = 0
var trebleSmooth = 0
var beatFlash = 0
var beatCD = 0
var scrollPhase = 0
var altPhase = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  beatCD = max(0, beatCD - dt)

  var bassRaw = 0
  var trebleRaw = 0
  var engRaw = 0

  if (light != -1) {
    bassRaw = (frequencyData[0] + frequencyData[1] + frequencyData[2] + frequencyData[3] + frequencyData[4]) * 0.2
    for (var b = 18; b < 32; b++) trebleRaw += frequencyData[b]
    trebleRaw /= 14
    engRaw = energyAverage
  } else {
    var demo = time(0.03)
    bassRaw = pow(wave(demo), 4) * 0.04
    trebleRaw = pow(wave(demo * 2 + 0.25), 6) * 0.03
    engRaw = (bassRaw + trebleRaw) * 0.5
  }

  var cleanEng = max(0, engRaw - NOISE_FLOOR)
  var cleanBass = max(0, bassRaw - NOISE_FLOOR * 0.8)
  var cleanTreb = max(0, trebleRaw - NOISE_FLOOR * 0.6)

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
  var bassVal = cleanBass * scale * 1.4
  var trebVal = cleanTreb * scale * 2.0

  avgEng = mix(avgEng, clamp(engVal, 0, 1.5), clamp(dt * 2.5, 0.01, 0.3))

  var bass = clamp(bassVal, 0, 1.0)
  var treble = clamp(trebVal, 0, 1.0)

  bassSmooth = (bass > bassSmooth) ? mix(bassSmooth, bass, 0.55) : mix(bassSmooth, bass, clamp(dt * 6, 0.02, 0.45))
  trebleSmooth = (treble > trebleSmooth) ? mix(trebleSmooth, treble, 0.6) : mix(trebleSmooth, treble, clamp(dt * 10, 0.02, 0.55))

  // Unclamped relative-peak kick detector (never saturates flat)
  if (bassVal > bassAvg * 1.24 + 0.04 && bassVal > 0.06 && beatCD <= 0) {
    beatFlash = clamp(0.55 + (bassVal - bassAvg) * 0.8, 0.55, 1.0)
    beatCD = 0.13
  }
  bassAvg = mix(bassAvg, bassVal, clamp(dt * 2.8, 0.02, 0.25))
  beatFlash = max(0, beatFlash - dt * 4.5)

  var vel = 0.18 + bassSmooth * 1.15 + beatFlash * 0.75
  scrollPhase = mod(scrollPhase + dt * vel, 1)
  altPhase = mod(altPhase - dt * (0.1 + trebleSmooth * 0.65), 1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.015, 1)
}

export function render(index) {
  var pct = index / pixelCount
  var bands = 3.0 + segDensity * 9.0

  var wMag = pow(wave(pct * bands - scrollPhase), 2.4)
  var wCyn = pow(wave(pct * bands - scrollPhase + 0.5), 2.4)
  var shimmer = pow(wave(pct * bands * 1.5 - altPhase), 3.5) * trebleSmooth

  var isCrown = (pct > CROWN) ? 1 : 0
  var bodyDrive = 0.16 + bassSmooth * 0.84
  var crownDrive = isCrown ? (0.1 + trebleSmooth * 0.9 + beatFlash * 0.45) : 0

  var magV = wMag * bodyDrive
  var cynV = wCyn * (0.14 + bassSmooth * 0.5 + trebleSmooth * 0.65) + shimmer * 0.5 + crownDrive * 0.45

  var totalV = clamp(magV + cynV + beatFlash * 0.2, 0, 1)
  if (totalV < 0.015) {
    hsv(0, 0, 0)
    return
  }

  var shift = autoPalette ? mod(hueShift + paletteDrift, 1) : hueShift
  var hueMag = mod(0.89 + shift, 1)
  var hueCyn = mod(0.53 + shift, 1)
  var ratioC = cynV / (magV + cynV + 0.001)
  var hue = mod(mix(hueMag, hueCyn, ratioC), 1)

  var whiteCore = clamp(beatFlash * 0.72 + (isCrown ? trebleSmooth * 0.4 : 0), 0, 0.88)
  var sat = clamp(1.0 - whiteCore, 0.1, 1)

  hsv(hue, sat, pow(totalV, 1.6))
}
