/*
  33 - Crystal - Forest Fireflies (Twilight Woodland Glow) [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Deeply peaceful midnight woodland sanctuary inside dark mirror glass:
  - Whisper-soft mossy forest-green ground mist at the pedestal base (0..18%)
  - Cool starlit twilight indigo veil high in the top 31cm diamond crown (75..106cm)
  - 16 warm golden-lime fireflies drifting lazily and blinking with realistic
    organic firefly bioluminescence (gentle double-pulse flash & dark rest)
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var density = 0.6        // number of active fireflies
var blinkSpeed = 0.45    // firefly blink & drift pace
var forestMist = 0.3     // subtle mossy twilight ambient glow (0 = pure dark night)
var autoPalette = 0      // OFF by default for authentic warm golden-lime fireflies; ON for fairy-glade colors
var paletteDrift = random(1)

export function sliderDensity(v) { density = v }
export function sliderBlinkSpeed(v) { blinkSpeed = v }
export function sliderForestMist(v) { forestMist = v }
export function toggleAutoPalette(v) { autoPalette = v }

var mistT = random(64)

// 16 organic fireflies with individual drift, blink cycle, and dark rest periods
var MAX_FLIES = 16
var fPos = array(MAX_FLIES)
var fVel = array(MAX_FLIES)
var fCycle = array(MAX_FLIES)   // 0..1 blink phase (0..0.38 = glowing pulse, 0.38..1.0 = resting dark)
var fRate = array(MAX_FLIES)
var fHue = array(MAX_FLIES)
var fDouble = array(MAX_FLIES)  // 1 = realistic double-blink firefly, 0 = smooth single pulse

function resetFly(i) {
  fPos[i] = 0.05 + random(0.88)
  fVel[i] = (random(1) - 0.5) * 0.045
  fCycle[i] = 0
  fRate[i] = 0.14 + random(0.22)
  // Authentic firefly warm yellow-lime to amber-gold (0.13..0.19)
  fHue[i] = 0.135 + random(0.055)
  fDouble[i] = (random(1) < 0.45) ? 1 : 0
}

for (var i = 0; i < MAX_FLIES; i++) {
  resetFly(i)
  fCycle[i] = random(1)
}

var flyV = array(pixelCount)
var flyH = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  flyV[p] = 0
  flyH[p] = 0.16
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  var spd = 0.4 + blinkSpeed * 1.4
  mistT = mod(mistT + dt * 0.18 * spd, 256)

  for (var p = 0; p < pixelCount; p++) flyV[p] = 0

  var count = floor(5 + density * (MAX_FLIES - 5))
  for (var i = 0; i < count; i++) {
    fCycle[i] += fRate[i] * spd * dt
    fPos[i] += fVel[i] * (0.6 + blinkSpeed * 0.7) * dt

    if (fPos[i] < 0.03) { fPos[i] = 0.03; fVel[i] = abs(fVel[i]) }
    if (fPos[i] > 0.96) { fPos[i] = 0.96; fVel[i] = -abs(fVel[i]) }

    if (fCycle[i] >= 1.0) {
      fCycle[i] -= 1.0
      // Gently wander direction during dark rest
      fVel[i] = (random(1) - 0.5) * 0.045
    }

    // Realistic firefly bioluminescent envelope: warm blink during 0..0.38, dark rest during 0.38..1.0
    var glow = 0
    if (fCycle[i] < 0.38) {
      var u = fCycle[i] / 0.38
      if (fDouble[i] == 1) {
        // Organic double-pulse flash
        glow = pow(sin(u * PI * 2.0), 2.0) * sin(u * PI)
      } else {
        // Smooth warm swell & fade
        glow = pow(sin(u * PI), 1.8)
      }
    }

    if (glow > 0.01) {
      var fIdx = fPos[i] * (pixelCount - 1)
      var i0 = clamp(floor(fIdx), 0, pixelCount - 1)
      var fracP = fIdx - i0
      var v0 = glow * (1.0 - fracP * 0.6)
      var v1 = glow * (0.4 + fracP * 0.6)
      if (v0 > flyV[i0]) { flyV[i0] = v0; flyH[i0] = fHue[i] }
      if (i0 + 1 < pixelCount && v1 > flyV[i0 + 1]) { flyV[i0 + 1] = v1; flyH[i0 + 1] = fHue[i] }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  var fv = flyV[index]
  if (fv > 0.015) {
    var fh = mod(flyH[index] + shift, 1)
    // Soft warm-white core at peak firefly flash, rich golden-lime outer glow
    var fs = clamp(0.95 - pow(fv, 2.5) * 0.55, 0.25, 0.98)
    hsv(fh, fs, pow(clamp(fv, 0, 1), 1.45))
    return
  }

  // Subtle twilight woodland atmosphere (mossy ground mist at base + cool night canopy in top 31cm crown)
  if (forestMist > 0.02) {
    var mWave = 0.5 + 0.5 * perlin(pct * 3.5, mistT, 1.3, 19)
    if (pct < 0.22) {
      var mossV = pow(1.0 - pct / 0.22, 1.8) * (0.5 + 0.5 * mWave) * forestMist * 0.22
      if (mossV > 0.006) {
        hsv(mod(0.34 + shift, 1), 0.88, pow(mossV, 1.5))
        return
      }
    } else if (pct >= CROWN) {
      var canopyU = (pct - CROWN) / (1.0 - CROWN)
      var skyV = pow(canopyU, 1.5) * (0.45 + 0.55 * mWave) * forestMist * 0.16
      if (skyV > 0.006) {
        hsv(mod(0.66 + shift, 1), 0.85, pow(skyV, 1.5))
        return
      }
    }
  }

  hsv(0, 0, 0)
}
