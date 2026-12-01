/*
  13 - Sound: Kinetic Sparks [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Sound-reactive evolution of Pixelblaze's classic "sparks"! Every beat and
  audio transient launches a volley of decelerating sparks up from the pedestal:
  - Soft hits shower the 6-rib lower body with glowing embers
  - Big kicks & drops rocket blazing sparks all the way up into the 3-rib diamond tip
  - Noise-gated auto-AGC adapts automatically from quiet rooms to loud speakers.
*/

var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var light = -1

var sensitivity = 0.55
var trail = 0.55
var hueShift = 0.0
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderTrail(v) { trail = v }
export function sliderHueShift(v) { hueShift = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Noise-gated PI AGC + unclamped relative-peak triggers
var agcI = 45
var gain = 45
var avgEng = 0.08
var bassAvg = 0.05
var engAvg = 0.05
var fireCD = 0

var NUM_SPARKS = 16
var sActive = array(NUM_SPARKS)
var sPos = array(NUM_SPARKS)
var sVel = array(NUM_SPARKS)
var sHue = array(NUM_SPARKS)

var pixels = array(pixelCount)
var pixHue = array(pixelCount)

for (var i = 0; i < NUM_SPARKS; i++) sActive[i] = 0

function launchVolley(count, power, baseHue) {
  var launched = 0
  for (var i = 0; i < NUM_SPARKS; i++) {
    if (sActive[i] == 0 && launched < count) {
      sActive[i] = 1
      sPos[i] = 0.0
      // Hit strength directly governs how high the sparks climb!
      sVel[i] = (0.55 + power * 1.15) * (0.75 + random(0.45))
      sHue[i] = mod(baseHue + (random(1) - 0.5) * 0.12, 1)
      launched++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  fireCD = max(0, fireCD - dt)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.015, 1)

  // Smooth cooling trail decay
  var decayRate = mix(10.0, 2.0, trail)
  var decay = pow(0.05, dt * decayRate * 0.5)
  for (var p = 0; p < pixelCount; p++) {
    pixels[p] *= decay
  }

  var bassRaw = 0
  var engRaw = 0
  var domFreq = 0
  if (light != -1) {
    bassRaw = (frequencyData[0] + frequencyData[1] + frequencyData[2] + frequencyData[3]) * 0.25
    engRaw = energyAverage
    domFreq = maxFrequency
  } else {
    var d = time(0.025)
    bassRaw = pow(wave(d), 7) * 0.05
    engRaw = bassRaw * 0.8
    domFreq = 180 + wave(time(0.09)) * 1800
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

  var shift = autoPalette ? mod(hueShift + paletteDrift, 1) : hueShift
  // Kick drum -> big volley of hot magenta/gold sparks rocketing to the crown
  if (bassVal > bassAvg * 1.22 + 0.04 && bassVal > 0.06 && fireCD <= 0) {
    var pwr = clamp(0.45 + (bassVal - bassAvg) * 0.8, 0.45, 1.0)
    var kickHue = mod(0.89 + shift + random(0.14), 1)
    launchVolley(3, pwr, kickHue)
    fireCD = 0.09
  } else if (engVal > engAvg * 1.22 + 0.035 && engVal > 0.05 && fireCD <= 0) {
    // Mid/high transient -> crisp cyan/violet spark shower
    var pitchNorm = clamp(log2(max(domFreq, 40) / 40) / 8, 0, 1)
    var midHue = mod(mix(0.50, 0.78, pitchNorm) + shift, 1)
    launchVolley(2, clamp(engVal * 0.85, 0.3, 0.85), midHue)
    fireCD = 0.075
  }

  bassAvg = mix(bassAvg, bassVal, clamp(dt * 2.8, 0.02, 0.25))
  engAvg = mix(engAvg, engVal, clamp(dt * 3.0, 0.02, 0.25))

  // Advance sparks with classic decelerating friction physics
  var friction = 0.95
  for (var i = 0; i < NUM_SPARKS; i++) {
    if (sActive[i] == 1) {
      var prevP = sPos[i]
      sPos[i] += sVel[i] * dt
      sVel[i] -= friction * dt

      if (sVel[i] <= 0.02 || sPos[i] >= 1.0) {
        sActive[i] = 0
      } else {
        var energy = clamp(sVel[i] * 0.9, 0.15, 1.0)
        var i0 = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
        var i1 = clamp(ceil(min(1, sPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
        for (var k = i0; k <= i1; k++) {
          if (energy > pixels[k]) {
            pixels[k] = energy
            pixHue[k] = sHue[i]
          }
        }
      }
    }
  }
}

export function render(index) {
  var v = pixels[index]
  if (v < 0.006) {
    hsv(0, 0, 0)
    return
  }
  // White-hot incandescent spark heads cooling into vivid neon trails
  var sat = clamp(1.0 - pow(v, 2.0) * 0.9, 0.04, 1)
  hsv(pixHue[index], sat, pow(clamp(v, 0, 1), 1.5))
}
