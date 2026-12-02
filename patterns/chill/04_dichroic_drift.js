/*
  04 - Dichroic Drift [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Inspired by dichroic glass & neon stage crystals at a hypnotic lounge tempo.
  Counter-drifting hot-magenta and electric-cyan silk ribbons weave smoothly up
  and down the crystal ribs across deep dark troughs; where the two ribbons
  intersect, saturation drops into a crisp white-hot specular refraction glint.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var speed = 1.35
var ribbonWidth = 0.45
var hueShift = 0.0 // 0 = Classic Synthwave Magenta + Cyan
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = 0.45 + v * 3.05 }
export function sliderWidth(v) { ribbonWidth = 0.15 + v * 0.75 }
export function sliderHueShift(v) { hueShift = v }
export function toggleAutoPalette(v) { autoPalette = v }

var phUp = 0
var phDown = 0
var phShimmer = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  phUp = mod(phUp + dt * (0.22 * speed), 1)
  phDown = mod(phDown - dt * (0.15 * speed), 1)
  phShimmer = mod(phShimmer + dt * (0.07 * speed), 1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.011, 1)
}

export function render(index) {
  var pct = index / pixelCount

  // Narrow, crisp ribbons with wide dark valleys between them
  var sharpness = mix(5.5, 1.8, ribbonWidth)

  // Ribbon A: Hot Magenta drifting upward (base -> apex)
  var wA = pow(wave(pct * 2.2 - phUp), sharpness)
  // Secondary fainter harmonic for layered mirror depth
  var wA2 = pow(wave(pct * 4.4 - phUp * 1.5 + 0.35), sharpness + 1.5) * 0.45
  var mag = clamp(wA + wA2, 0, 1)

  // Ribbon B: Electric Cyan gliding downward (apex -> base)
  var wB = pow(wave(pct * 1.7 - phDown + 0.15 * sin(phShimmer * PI2)), sharpness)
  var wB2 = pow(wave(pct * 3.4 - phDown * 1.3 + 0.6), sharpness + 1.5) * 0.4
  var cyn = clamp(wB + wB2, 0, 1)

  // Intersection energy = dichroic white-hot specular highlight!
  var cross = min(mag, cyn)
  var totalV = clamp(mag + cyn, 0, 1)

  if (totalV < 0.008) {
    hsv(0, 0, 0)
    return
  }

  // Palette hues: Hot Magenta (0.89) & Electric Cyan (0.53), rotatable via sliderHueShift
  var shift = autoPalette ? mod(hueShift + paletteDrift, 1) : hueShift
  var hueA = mod(0.89 + shift, 1)
  var hueB = mod(0.53 + shift, 1)

  // Blend smoothly through electric violet (0.72) where they meet
  var ratioB = cyn / (mag + cyn + 0.001)
  var hue = mod(mix(hueA, hueB, ratioB), 1)

  // Drop saturation sharply at wave intersections and peaks for pure crystal refraction
  var sat = clamp(1.0 - pow(cross, 0.9) * 0.88 - pow(totalV, 4) * 0.22, 0, 1)
  var outV = pow(clamp(totalV + cross * 0.4, 0, 1), 1.75)

  hsv(hue, sat, outV)
}
