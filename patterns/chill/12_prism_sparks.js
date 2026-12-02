/*
  12 - Prism Sparks [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Inspired by Pixelblaze's classic "sparks" physics: glowing sparks launch upward
  from the pedestal at varied velocities, decelerate smoothly under friction as
  they climb through the 6 lower ribs into the 3 diamond crown facets, and leave
  incandescent cooling trails against dark obsidian glass.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var speed = 0.55
var trail = 0.55
var palette = 0.0 // 0 = Molten Opal (white->gold->magenta), 0.5 = Dichroic (white->cyan->violet), 1 = Diamond Ice
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = 0.25 + v * 1.35 }
export function sliderTrail(v) { trail = v }
export function sliderPalette(v) { palette = v }
export function toggleAutoPalette(v) { autoPalette = v }

var NUM_SPARKS = 10
var sparkPos = array(NUM_SPARKS)
var sparkVel = array(NUM_SPARKS)
var sparkHue = array(NUM_SPARKS)

var pixels = array(pixelCount)
var pixHue = array(pixelCount)

function launchSpark(i, initial) {
  sparkPos[i] = initial ? random(0.8) : 0.0
  // Varied velocities so some crest near the girdle (0.57) and strong ones reach the apex (1.0)
  sparkVel[i] = 0.38 + random(0.75)
  sparkHue[i] = random(1)
}

for (var i = 0; i < NUM_SPARKS; i++) {
  launchSpark(i, 1)
}

function activePal() {
  return autoPalette ? wave(paletteDrift + palette * 0.5) : palette
}

function getCoolingHue(v, seed) {
  var pal = activePal()
  // v goes from 1 (hot head) -> 0 (cooling tail)
  if (pal < 0.5) {
    var k = pal * 2
    // Molten Opal: Gold (0.12) -> Coral (0.01) -> Magenta (0.87)
    var opal = mod(mix(0.86, 1.12, v) + (seed - 0.5) * 0.05, 1)
    // Dichroic: Deep Indigo/Violet (0.78) -> Electric Cyan (0.52)
    var dich = mod(mix(0.78, 0.51, v) + (seed - 0.5) * 0.06, 1)
    return mod(mix(opal, dich, k), 1)
  } else {
    var k2 = (pal - 0.5) * 2
    var dich2 = mod(mix(0.78, 0.51, v) + (seed - 0.5) * 0.06, 1)
    // Diamond Ice: Cobalt (0.64) -> Ice Blue (0.56)
    var ice = mod(mix(0.66, 0.55, v) + (seed - 0.5) * 0.04, 1)
    return mod(mix(dich2, ice, k2), 1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.012, 1)

  // Smooth cooling trail decay
  var decayRate = mix(8.5, 1.8, trail)
  var decay = pow(0.05, dt * decayRate * 0.5)
  for (var p = 0; p < pixelCount; p++) {
    pixels[p] *= decay
  }

  // Friction decelerates sparks gracefully as they climb
  var friction = 0.42 * speed
  for (var i = 0; i < NUM_SPARKS; i++) {
    var prevP = sparkPos[i]
    sparkPos[i] += sparkVel[i] * speed * dt
    sparkVel[i] -= friction * dt

    if (sparkVel[i] <= 0.02 || sparkPos[i] >= 1.0) {
      launchSpark(i, 0)
    } else {
      // Paint continuous anti-aliased energy along the spark's path this frame
      var energy = clamp(sparkVel[i] * 1.15, 0.15, 1.0)
      var i0 = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(min(1, sparkPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = i0; k <= i1; k++) {
        if (energy > pixels[k]) {
          pixels[k] = energy
          pixHue[k] = sparkHue[i]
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

  var h = getCoolingHue(v, pixHue[index])
  // Incandescent white-hot spark head cooling into deeply saturated color tail
  var iceExtra = (palette > 0.7) ? (palette - 0.7) * 1.4 : 0
  var sat = clamp(1.0 - pow(v, 2.2) * 0.88 - iceExtra * 0.5, 0.04, 1)
  hsv(h, sat, pow(clamp(v, 0, 1), 1.55))
}
