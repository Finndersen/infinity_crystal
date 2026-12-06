/*
  13 - Sound: Kinetic Sparks [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Sound-reactive evolution of Pixelblaze's classic "sparks" with crown geometry:
  - Bass kicks launch blazing volleys of sparks up from the pedestal toward the crown
  - Spectral flux (snares / synths / rhythmic shifts) showers cyan/violet sparks
    independently of overall volume
  - Sparks crossing the 75cm crown collar into the top 31cm diamond glint white-hot
  - Treble / hi-hat hits pop crisp diamond micro-sparkles inside the top 31cm crown!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var maxFrequency = 0
export var light = -1

var sensitivity = 0.55
var trail = 0.55
var hueShift = 0.0
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderTrail(v) { trail = v }
export function sliderHueShift(v) { hueShift = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free per-band + spectral flux baselines
var bassAvg = 0.003
var trebAvg = 0.002
var fluxAvg = 0.15
var prevBins = array(32)
var fireCD = 0
var trebCD = 0

var NUM_SPARKS = 16
var sActive = array(NUM_SPARKS)
var sPos = array(NUM_SPARKS)
var sVel = array(NUM_SPARKS)
var sHue = array(NUM_SPARKS)

var pixels = array(pixelCount)
var pixHue = array(pixelCount)

for (var i = 0; i < NUM_SPARKS; i++) sActive[i] = 0
for (var b = 0; b < 32; b++) prevBins[b] = 0

function launchVolley(count, power, baseHue) {
  var launched = 0
  for (var i = 0; i < NUM_SPARKS; i++) {
    if (sActive[i] == 0 && launched < count) {
      sActive[i] = 1
      sPos[i] = 0.0
      // Hit strength directly governs how high the sparks climb!
      sVel[i] = (0.58 + power * 1.15) * (0.75 + random(0.45))
      sHue[i] = mod(baseHue + (random(1) - 0.5) * 0.12, 1)
      launched++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  fireCD = max(0, fireCD - dt)
  trebCD = max(0, trebCD - dt)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.015, 1)

  // Smooth cooling trail decay
  var decayRate = mix(10.0, 2.0, trail)
  var decay = pow(0.05, dt * decayRate * 0.5)
  for (var p = 0; p < pixelCount; p++) {
    pixels[p] *= decay
  }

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
    trebSum = pow(wave(time(0.016) + 0.5), 7) * 0.03
    totalSpec = bassSum + trebSum + 0.01
    posFlux = bassSum * 0.65
  }

  var hasAudio = (engRaw > 0.0005 || totalSpec > 0.0008) ? 1 : 0
  var normFlux = (totalSpec > 0.0008) ? clamp(posFlux / totalSpec, 0, 1.5) : 0

  var ratioThresh = mix(1.85, 1.18, sensitivity)
  var minFloor = mix(0.0025, 0.0004, sensitivity)

  var bassRatio = bassSum / max(bassAvg, minFloor)
  var trebRatio = trebSum / max(trebAvg, minFloor * 0.7)
  var fluxRatio = normFlux / max(fluxAvg, 0.08)

  var shift = autoPalette ? mod(hueShift + paletteDrift, 1) : hueShift

  // 1. BASS KICK -> big volley of hot magenta/gold sparks rocketing up into the crown
  if (hasAudio && bassSum > minFloor && bassRatio > ratioThresh && fireCD <= 0) {
    var pwr = clamp((bassRatio - 1.0) * 0.65 + 0.50, 0.45, 1.0)
    var kickHue = mod(0.89 + shift + random(0.14), 1)
    launchVolley(3, pwr, kickHue)
    fireCD = 0.095
  } else if (hasAudio && totalSpec > minFloor * 1.5 && fluxRatio > ratioThresh * 1.08 && normFlux > 0.16 && fireCD <= 0) {
    // 2. SPECTRAL FLUX (snares / synths / musical dynamism) -> cyan/violet spark shower
    var midHue = mod(0.50 + random(0.28) + shift, 1)
    launchVolley(2, clamp(normFlux * 0.95, 0.35, 0.88), midHue)
    fireCD = 0.08
  }

  // 3. TREBLE / HI-HAT -> crisp diamond micro-sparkles inside the top 31cm crown
  if (hasAudio && trebSum > minFloor * 0.65 && trebRatio > ratioThresh * 1.04 && trebCD <= 0) {
    var cStart = floor(CROWN * pixelCount)
    var cSpan = max(1, pixelCount - 1 - cStart)
    for (var s = 0; s < 3; s++) {
      var cIdx = clamp(cStart + floor(random(cSpan)), cStart, pixelCount - 1)
      pixels[cIdx] = max(pixels[cIdx], 0.82 + random(0.18))
      pixHue[cIdx] = mod(0.52 + shift + random(0.08), 1)
    }
    trebCD = 0.07
  }

  var avgRate = clamp(dt * 2.2, 0.015, 0.2)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)
  fluxAvg = mix(fluxAvg, max(normFlux, 0.08), avgRate)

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
        // Subtle diamond glint boost once sparks reach the top 31cm crown
        var crownBoost = (sPos[i] >= CROWN) ? 1.25 : 1.0
        var energy = clamp(sVel[i] * 0.9 * crownBoost, 0.15, 1.0)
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
  var pct = index / pixelCount
  // White-hot incandescent spark heads (extra crisp in the top 31cm diamond crown)
  var crownWhite = (pct >= CROWN) ? 0.95 : 0.88
  var sat = clamp(1.0 - pow(v, 2.0) * crownWhite, 0.04, 1)
  hsv(pixHue[index], sat, pow(clamp(v, 0, 1), 1.5))
}
