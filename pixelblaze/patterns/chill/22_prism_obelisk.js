/*
  22 - Prism Obelisk (Reworked) [Chill / Geometry-Aware Showpiece]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Choreographed specifically around your crystal's 60cm / 106cm architecture:
  1. Crisp luminous energy pulses glide up all 6 lower ribs through dark glass.
  2. Each pulse slams into the girdle seam (0.566), igniting a bright collar
     flash and launching a contrasting jewel wave up the 3 diamond crown ridges.
  3. The crown wave pinches into a blazing white-hot apex jewel at the tip (1.0)
     and echoes back down the diamond facets as sparkling refraction dust!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 1.0
var contrast = 0.65
var palette = 0.0 // 0 = Cobalt Pillar / Gold-Cyan Crown, 0.5 = Magenta Pillar / Ice-Cyan Crown, 1 = Emerald Pillar / Rose-Gold Crown
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = 0.35 + v * 1.85 }
export function sliderContrast(v) { contrast = v }
export function sliderPalette(v) { palette = v }
export function toggleAutoPalette(v) { autoPalette = v }

// 3 staggered energy pulses ascending the lower 6-rib pillar
var NUM_PULSES = 3
var pPos = array(NUM_PULSES)
for (var i = 0; i < NUM_PULSES; i++) {
  pPos[i] = (i / NUM_PULSES) * CROWN
}

// Crown waves launched whenever a lower pulse strikes the girdle
var MAX_WAVES = 3
var wActive = array(MAX_WAVES)
var wPos = array(MAX_WAVES)
var wDir = array(MAX_WAVES) // 1 = rising to apex, -1 = echoing back down crown
var wLife = array(MAX_WAVES)
for (var w = 0; w < MAX_WAVES; w++) wActive[w] = 0

var girdleFlash = 0
var apexFlash = 0

var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixW = array(pixelCount)

function activePal() {
  return autoPalette ? wave(paletteDrift + palette * 0.5) : palette
}

function pillarHue() {
  var pal = activePal()
  if (pal < 0.5) return mix(0.65, 0.88, pal * 2)      // Deep Cobalt -> Hot Magenta
  return mod(mix(0.88, 1.44, (pal - 0.5) * 2), 1)     // Hot Magenta -> Deep Emerald
}

function crownHue() {
  var pal = activePal()
  if (pal < 0.5) return mod(mix(0.11, 0.52, pal * 2), 1) // Molten Gold -> Electric Cyan
  return mod(mix(0.52, 0.94, (pal - 0.5) * 2), 1)        // Electric Cyan -> Rose Gold
}

function launchCrownWave() {
  for (var w = 0; w < MAX_WAVES; w++) {
    if (wActive[w] == 0) {
      wActive[w] = 1
      wPos[w] = CROWN
      wDir[w] = 1
      wLife[w] = 1.0
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.011, 1)

  girdleFlash = max(0, girdleFlash - dt * 3.8)
  apexFlash = max(0, apexFlash - dt * 3.2)

  // Clean trail decay leaves deep obsidian dark space between pulses
  var decayRate = mix(3.2, 8.5, contrast)
  var decay = pow(0.04, dt * decayRate * 0.45)
  var wDecay = pow(0.01, dt * 4.5)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixW[p] *= wDecay
  }

  var pH = pillarHue()
  var cH = crownHue()

  // 1. Advance lower-pillar pulses smoothly from base (0.0) -> girdle (CROWN)
  var pVel = 0.24 * speed
  for (var i = 0; i < NUM_PULSES; i++) {
    var prevP = pPos[i]
    pPos[i] += pVel * dt

    if (pPos[i] >= CROWN) {
      pPos[i] -= CROWN
      girdleFlash = 1.0
      launchCrownWave()
    } else {
      // Paint sleek sub-pixel comet pulse rising up all 6 lower seams
      var r = 0.032
      var sIdx = clamp(floor((min(prevP, pPos[i]) - r) * pixelCount), 0, pixelCount - 1)
      var eIdx = clamp(ceil((max(prevP, pPos[i]) + r) * pixelCount), 0, pixelCount - 1)
      for (var k = sIdx; k <= eIdx; k++) {
        var kp = k / pixelCount
        if (kp < CROWN) {
          var d = abs(kp - pPos[i]) / r
          if (d < 1) {
            var shape = pow(1 - d, 1.5)
            if (shape > pixV[k]) {
              pixV[k] = shape
              pixH[k] = mod(pH + (kp / CROWN) * 0.05, 1)
              pixW[k] = max(pixW[k], pow(shape, 2.5) * 0.5)
            }
          }
        }
      }
    }
  }

  // 2. Advance diamond-crown waves (surge to apex -> pinch -> echo back down crown!)
  var cVel = 0.55 * speed
  for (var w = 0; w < MAX_WAVES; w++) {
    if (wActive[w] == 1) {
      var prevW = wPos[w]
      wPos[w] += wDir[w] * cVel * dt

      if (wDir[w] == 1 && wPos[w] >= 1.0) {
        wPos[w] = 1.0
        wDir[w] = -1
        wLife[w] = 0.65
        apexFlash = 1.0
      } else if (wDir[w] == -1 && wPos[w] <= CROWN) {
        wActive[w] = 0
        continue
      }

      var wr = 0.038
      var ws = clamp(floor((min(prevW, wPos[w]) - wr) * pixelCount), 0, pixelCount - 1)
      var we = clamp(ceil((max(prevW, wPos[w]) + wr) * pixelCount), 0, pixelCount - 1)
      for (var k2 = ws; k2 <= we; k2++) {
        var kp2 = k2 / pixelCount
        if (kp2 >= CROWN) {
          var d2 = abs(kp2 - wPos[w]) / wr
          if (d2 < 1) {
            var sh = pow(1 - d2, 1.4) * wLife[w]
            if (sh > pixV[k2]) {
              pixV[k2] = sh
              pixH[k2] = mod(cH + ((kp2 - CROWN) / (1 - CROWN)) * 0.06, 1)
              pixW[k2] = max(pixW[k2], pow(sh, 1.8) * 0.85)
            }
          }
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var pH = pillarHue()
  var cH = crownHue()

  // Crisp girdle collar ring flash at CROWN (0.566)
  var gDist = abs(pct - CROWN)
  var gV = (gDist < 0.028) ? pow(1 - gDist / 0.028, 1.6) * (0.1 + girdleFlash * 0.9) : 0

  // Blazing apex jewel pinch at tip (pct > 0.82)
  var aV = (pct > 0.82 && apexFlash > 0.01) ? pow((pct - 0.82) / 0.18, 2.0) * apexFlash : 0

  var pv = pixV[index]
  if (aV >= pv && aV > gV && aV > 0.01) {
    hsv(cH, clamp(0.45 - aV * 0.45, 0, 1), pow(clamp(aV, 0, 1), 1.3))
  } else if (gV >= pv && gV > 0.01) {
    hsv(mix(pH, cH, 0.5), clamp(0.85 - gV * 0.8, 0.05, 1), pow(clamp(gV, 0, 1), 1.35))
  } else if (pv > 0.008) {
    hsv(pixH[index], clamp(1 - pixW[index] * 0.85, 0.05, 1), pow(clamp(pv, 0, 1), 1.5))
  } else {
    hsv(0, 0, 0)
  }
}
