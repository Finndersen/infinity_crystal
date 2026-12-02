/*
  01 - Diamond Quartz (Effervescence) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Frosted-white and faint ice-lilac pinpoint glints drifting gently upward like
  champagne bubbles inside smoked quartz, layered over an ultra-slow pearlescent
  shimmer veil. High dark-space contrast for maximum infinity-mirror depth.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.45
var density = 0.65
var tint = 0.35 // 0 = pure ice white, 0.35 = soft quartz lilac, 0.8 = warm champagne
var autoPalette = 1
var paletteDrift = random(1) // fresh random starting tint on every launch

export function sliderSpeed(v) { speed = 0.1 + v * 0.9 }
export function sliderDensity(v) { density = 0.2 + v * 0.8 }
export function sliderTint(v) { tint = v }
export function toggleAutoPalette(v) { autoPalette = v }

var NUM_SPARKS = 36
var sPos = array(NUM_SPARKS)
var sVel = array(NUM_SPARKS)
var sPhase = array(NUM_SPARKS)
var sRate = array(NUM_SPARKS)
var sTint = array(NUM_SPARKS)

var bufV = array(pixelCount)
var bufH = array(pixelCount)
var bufS = array(pixelCount)

var veilPhase = 0

function resetSpark(i, randomHeight) {
  sPos[i] = randomHeight ? random(1) : -0.02 - random(0.15)
  sVel[i] = 0.03 + random(0.085)
  sPhase[i] = random(1)
  sRate[i] = 0.25 + random(0.75)
  sTint[i] = random(1)
}

for (var i = 0; i < NUM_SPARKS; i++) {
  resetSpark(i, 1)
}

function activeTint() {
  return autoPalette ? wave(paletteDrift + tint * 0.5) : tint
}

function getBaseHue(r) {
  var t = activeTint()
  // Smoothly blends between ice-blue (0.58), quartz lilac (0.76), and champagne gold (0.11)
  if (t < 0.5) {
    var k = t * 2
    return mix(0.58, 0.76, k) + (r - 0.5) * 0.06
  } else {
    var k2 = (t - 0.5) * 2
    // Interpolate lilac (0.76 -> 1.11 wrapped) to warm champagne gold
    return mod(mix(0.76, 1.11, k2) + (r - 0.5) * 0.05, 1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  veilPhase = mod(veilPhase + dt * (0.045 * speed), 1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.012, 1)

  // Soft trail decay so fast sparkles leave a subtle frosted glint
  var decay = pow(0.06, dt * 3.5)
  for (var p = 0; p < pixelCount; p++) {
    bufV[p] *= decay
  }

  var activeCount = floor(8 + density * (NUM_SPARKS - 8))
  var baseSat = (tint < 0.1) ? 0.08 : mix(0.12, 0.34, sin(tint * PI))

  for (var i = 0; i < activeCount; i++) {
    sPos[i] += sVel[i] * speed * dt
    sPhase[i] = mod(sPhase[i] + sRate[i] * speed * dt, 1)

    if (sPos[i] > 1.04) {
      resetSpark(i, 0)
    }

    if (sPos[i] >= 0 && sPos[i] <= 1) {
      // Crisp twinkling envelope: sparks gently breathe in and glint sharply
      var twinkle = wave(sPhase[i])
      var glint = pow(twinkle, 2.2)

      // Fade smoothly at base entrance and pinch gently near apex
      var edgeFade = clamp(sPos[i] * 14, 0, 1) * clamp((1.02 - sPos[i]) * 12, 0, 1)
      var brightness = (0.25 + 0.75 * glint) * edgeFade

      // Sub-pixel splat across 2 neighboring LEDs for silky high-density COB glide
      var fIdx = sPos[i] * (pixelCount - 1)
      var i0 = floor(fIdx)
      var fracP = fIdx - i0
      var w0 = 1 - fracP
      var w1 = fracP

      var h = getBaseHue(sTint[i])
      // Specular white-hot peak when twinkle is near maximum
      var s = clamp(baseSat * (1 - glint * 0.82), 0, 1)

      if (i0 >= 0 && i0 < pixelCount) {
        var v0 = brightness * w0
        if (v0 > bufV[i0]) {
          bufV[i0] = v0
          bufH[i0] = h
          bufS[i0] = s
        }
      }
      if (i0 + 1 >= 0 && i0 + 1 < pixelCount) {
        var v1 = brightness * w1
        if (v1 > bufV[i0 + 1]) {
          bufV[i0 + 1] = v1
          bufH[i0 + 1] = h
          bufS[i0 + 1] = s
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Whisper-faint translucent quartz veil drifting upward
  var veilWave = pow(wave(pct * 1.5 - veilPhase), 4)
  var crownBoost = (pct > CROWN) ? 1.15 : 1.0
  var veilV = veilWave * 0.055 * crownBoost
  var veilH = getBaseHue(0.5)
  var veilS = (tint < 0.1) ? 0.15 : 0.42

  var sv = bufV[index]
  if (sv > veilV) {
    // Gamma curve keeps dark glass deeply black while diamond cores pop
    var outV = pow(clamp(sv, 0, 1), 1.7)
    hsv(bufH[index], bufS[index], outV)
  } else {
    hsv(veilH, veilS, veilV)
  }
}
