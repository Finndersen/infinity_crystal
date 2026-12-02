/*
  02 - Bioluminescent Swarm [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Independent 6-12 LED glowing capsules ("deep-sea pods") gliding smoothly up and
  down through dark obsidian glass at varied speeds. When two pods cross paths,
  their overlap blooms into a bright bioluminescent aqua/white flash.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var speed = 1.6
var podLength = 0.055 // fraction of strip length (~9 LEDs at 170 px)
var paletteOffset = 0.0 // shifts starting palette; auto-drifts smoothly over time
var autoPalette = 1
var paletteDrift = random(1) // fresh random starting palette on every launch

export function sliderSpeed(v) { speed = 0.6 + v * 3.4 }
export function sliderPodLength(v) { podLength = 0.03 + v * 0.075 }
export function sliderPalette(v) { paletteOffset = v }
export function toggleAutoPalette(v) { autoPalette = v }

var NUM_PODS = 9
var pPos = array(NUM_PODS)
var pVel = array(NUM_PODS)
var pHueOff = array(NUM_PODS)
var pLenScale = array(NUM_PODS)

var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixOverlap = array(pixelCount)

function initPod(i) {
  pPos[i] = random(1)
  var dir = (i % 3 == 0) ? -1 : 1 // Mostly drifting upward, a third gliding gently down
  pVel[i] = dir * (0.09 + random(0.14))
  pHueOff[i] = random(1)
  pLenScale[i] = 0.7 + random(0.65)
}

for (var i = 0; i < NUM_PODS; i++) {
  initPod(i)
}

function paletteHue(t) {
  // Seamless 3-stage bioluminescent loop:
  // 0.00 -> Abyss Cobalt (0.65) & Violet (0.78)
  // 0.33 -> Deep-Sea Aqua (0.46) & Electric Cyan (0.56)
  // 0.66 -> Cosmic Indigo (0.74) & Orchid Rose (0.91)
  // 1.00 -> loops seamlessly back to Abyss Cobalt & Violet
  var p = autoPalette ? mod(paletteOffset + paletteDrift, 1) : paletteOffset
  var hA, hB
  if (p < 0.3333) {
    var k1 = p * 3
    hA = mix(0.65, 0.46, k1)
    hB = mix(0.78, 0.56, k1)
  } else if (p < 0.6667) {
    var k2 = (p - 0.3333) * 3
    hA = mix(0.46, 0.74, k2)
    hB = mix(0.56, 0.91, k2)
  } else {
    var k3 = (p - 0.6667) * 3
    hA = mix(0.74, 0.65, k3)
    hB = mix(0.91, 0.78, k3)
  }
  return mod(mix(hA, hB, t), 1)
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)

  // Subtle continuous palette evolution (~75 seconds per full 3-palette cycle)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.013, 1)

  for (var p = 0; p < pixelCount; p++) {
    pixV[p] = 0
    pixH[p] = 0
    pixOverlap[p] = 0
  }

  for (var i = 0; i < NUM_PODS; i++) {
    pPos[i] += pVel[i] * speed * dt

    // Smooth wrap with margin so pods enter and exit cleanly past base and apex
    if (pPos[i] > 1.15) {
      pPos[i] = -0.15
      pVel[i] = 0.09 + random(0.14)
    } else if (pPos[i] < -0.15) {
      pPos[i] = 1.15
      pVel[i] = -(0.09 + random(0.14))
    }

    var len = podLength * pLenScale[i]
    var dir = (pVel[i] >= 0) ? 1 : -1

    // Bounding pixel range for this capsule
    var minPct = pPos[i] - len * 1.1
    var maxPct = pPos[i] + len * 1.1
    var startIdx = clamp(floor(minPct * pixelCount), 0, pixelCount - 1)
    var endIdx = clamp(ceil(maxPct * pixelCount), 0, pixelCount - 1)

    for (var idx = startIdx; idx <= endIdx; idx++) {
      var pct = idx / pixelCount
      // Signed offset relative to pod head along travel direction
      var rel = (pct - pPos[i]) * dir

      // Asymmetric teardrop capsule: crisp glowing nose (+0.25*len), smooth comet tail (-1.0*len)
      var shape = 0
      if (rel > 0 && rel < len * 0.3) {
        shape = 1 - (rel / (len * 0.3))
        shape = sqrt(shape)
      } else if (rel <= 0 && rel > -len) {
        shape = 1 + (rel / len)
        shape = pow(shape, 1.8)
      }

      if (shape > 0.005) {
        var tailGrad = clamp(1 + rel / len, 0, 1) // 1 at head, 0 at tail tip
        var h = paletteHue(mod(pHueOff[i] * 0.4 + tailGrad * 0.6, 1))

        if (pixV[idx] > 0.05) {
          // Crossing glow! Track overlap so intersections flare bright bioluminescent white
          pixOverlap[idx] = min(1, pixOverlap[idx] + min(pixV[idx], shape) * 1.4)
        }

        var combined = min(1, pixV[idx] + shape)
        if (shape >= pixV[idx]) {
          pixH[idx] = h
        }
        pixV[idx] = combined
      }
    }
  }
}

export function render(index) {
  var v = pixV[index]
  if (v < 0.004) {
    hsv(0, 0, 0)
    return
  }

  var overlap = pixOverlap[index]
  // Slight white-hot core on pod heads + bright cyan-white flare on intersections
  var sat = clamp(1.0 - pow(v, 3) * 0.38 - overlap * 0.65, 0, 1)
  var outV = pow(clamp(v + overlap * 0.35, 0, 1), 1.8)
  hsv(pixH[index], sat, outV)
}
