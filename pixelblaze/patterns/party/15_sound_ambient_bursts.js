/*
  15 - Sound: Ambient Aurora Bursts [Chill + Sound-Reactive Hybrid]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  A hypnotic, dark-glass chill background (slow bioluminescent deep-blue/violet
  pods gliding gently through the crystal) that blooms with extra bursts of
  vibrant color whenever music or room sound hits—mapped by frequency:
  - Bass (bins 0..5)   -> warm molten gold & hot magenta blooms in the 6-rib body
  - Mids (bins 6..16)  -> electric cyan & emerald waves expanding around the girdle
  - Treble (bins 17..31) -> crisp diamond-white & lilac glints in the 3-rib crown!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var bgLevel = 0.55
var burstDecay = 0.55

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderBackground(v) { bgLevel = v }
export function sliderBurstDecay(v) { burstDecay = v }

// Noise-gated auto-AGC + per-band relative-peak detectors
var agcI = 45
var gain = 45
var avgEng = 0.08
var bassAvg = 0.05
var midAvg = 0.05
var trebAvg = 0.05
var bassCD = 0
var midCD = 0
var trebCD = 0

// Chill background bioluminescent pods (always gently alive, even in silence)
var NUM_PODS = 6
var pPos = array(NUM_PODS)
var pVel = array(NUM_PODS)
for (var p = 0; p < NUM_PODS; p++) {
  pPos[p] = random(1)
  pVel[p] = ((p % 3 == 0) ? -1 : 1) * (0.07 + random(0.09))
}

// Expanding frequency-colored burst rings
var MAX_BURSTS = 10
var bActive = array(MAX_BURSTS)
var bCenter = array(MAX_BURSTS)
var bRadius = array(MAX_BURSTS)
var bSpeed = array(MAX_BURSTS)
var bLife = array(MAX_BURSTS)
var bHue = array(MAX_BURSTS)
var bWhite = array(MAX_BURSTS)

for (var b = 0; b < MAX_BURSTS; b++) bActive[b] = 0

var bgV = array(pixelCount)
var bgH = array(pixelCount)

function spawnBurst(center, hue, spd, whiteAmt) {
  for (var b = 0; b < MAX_BURSTS; b++) {
    if (bActive[b] == 0) {
      bActive[b] = 1
      bCenter[b] = center
      bRadius[b] = 0.015
      bSpeed[b] = spd
      bLife[b] = 1.0
      bHue[b] = hue
      bWhite[b] = whiteAmt
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  bassCD = max(0, bassCD - dt)
  midCD = max(0, midCD - dt)
  trebCD = max(0, trebCD - dt)

  // 1. Update chill bioluminescent background pods
  for (var idx = 0; idx < pixelCount; idx++) {
    bgV[idx] = 0
    bgH[idx] = 0.66
  }

  if (bgLevel > 0.02) {
    var podLen = 0.06
    for (var p = 0; p < NUM_PODS; p++) {
      pPos[p] += pVel[p] * dt
      if (pPos[p] > 1.12) pPos[p] = -0.12
      if (pPos[p] < -0.12) pPos[p] = 1.12

      var sIdx = clamp(floor((pPos[p] - podLen) * pixelCount), 0, pixelCount - 1)
      var eIdx = clamp(ceil((pPos[p] + podLen) * pixelCount), 0, pixelCount - 1)
      for (var k = sIdx; k <= eIdx; k++) {
        var d = abs(k / pixelCount - pPos[p]) / podLen
        if (d < 1) {
          var v = pow(1 - d, 1.8) * (0.28 + bgLevel * 0.55)
          if (v > bgV[k]) {
            bgV[k] = v
            bgH[k] = mix(0.64, 0.74, (p % 2 == 0) ? 0.2 : 0.8)
          }
        }
      }
    }
  }

  // 2. Process live audio with noise-gated auto-AGC
  var bassRaw = 0
  var midRaw = 0
  var trebRaw = 0
  var engRaw = 0

  if (light != -1) {
    for (var i = 0; i < 6; i++) bassRaw += frequencyData[i]
    bassRaw /= 6
    for (var j = 6; j < 17; j++) midRaw += frequencyData[j]
    midRaw /= 11
    for (var t = 17; t < 32; t++) trebRaw += frequencyData[t]
    trebRaw /= 15
    engRaw = energyAverage
  } else {
    var dDemo = time(0.04)
    bassRaw = pow(wave(dDemo), 7) * 0.04
    midRaw = pow(wave(dDemo * 1.5 + 0.35), 7) * 0.03
    trebRaw = pow(wave(dDemo * 3 + 0.15), 9) * 0.03
    engRaw = (bassRaw + midRaw + trebRaw) * 0.35
  }

  var cleanEng = max(0, engRaw - NOISE_FLOOR)
  var cleanBass = max(0, bassRaw - NOISE_FLOOR * 0.8)
  var cleanMid = max(0, midRaw - NOISE_FLOOR * 0.7)
  var cleanTreb = max(0, trebRaw - NOISE_FLOOR * 0.6)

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
  var midVal = cleanMid * scale * 1.65
  var trebVal = cleanTreb * scale * 2.2
  avgEng = mix(avgEng, clamp(engVal, 0, 1.5), clamp(dt * 2.5, 0.01, 0.3))

  // Bass -> warm molten gold / hot magenta bloom in lower 6-rib body (0.05..0.48)
  if (bassVal > bassAvg * 1.22 + 0.04 && bassVal > 0.06 && bassCD <= 0) {
    var bH = (random(1) < 0.55) ? (0.89 + random(0.05)) : (0.06 + random(0.06))
    spawnBurst(0.06 + random(0.40), bH, 0.28 + random(0.18), 0.55)
    bassCD = 0.14
  }
  bassAvg = mix(bassAvg, bassVal, clamp(dt * 2.8, 0.02, 0.25))

  // Mids -> vibrant electric cyan / aqua / emerald wave around the girdle (0.35..0.72)
  if (midVal > midAvg * 1.22 + 0.035 && midVal > 0.05 && midCD <= 0) {
    var mH = 0.44 + random(0.13)
    spawnBurst(0.35 + random(0.37), mH, 0.34 + random(0.22), 0.65)
    midCD = 0.12
  }
  midAvg = mix(midAvg, midVal, clamp(dt * 3.0, 0.02, 0.25))

  // Treble -> crisp diamond-white & lilac starlight burst inside the top 31cm crown (CROWN..0.98)
  if (trebVal > trebAvg * 1.24 + 0.035 && trebVal > 0.05 && trebCD <= 0) {
    var tH = 0.72 + random(0.10)
    spawnBurst(CROWN + 0.03 + random(0.24), tH, 0.24 + random(0.20), 0.92)
    trebCD = 0.10
  }
  trebAvg = mix(trebAvg, trebVal, clamp(dt * 3.2, 0.02, 0.25))

  // 3. Expand & fade active sound bursts
  var lifeDrain = mix(2.6, 0.65, burstDecay)
  for (var b = 0; b < MAX_BURSTS; b++) {
    if (bActive[b] == 1) {
      bRadius[b] += bSpeed[b] * dt
      bLife[b] -= lifeDrain * dt
      if (bLife[b] <= 0) {
        bActive[b] = 0
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Sum frequency bursts at this pixel (blooming glowing shells)
  var burstV = 0
  var burstH = 0.52
  var burstW = 0

  for (var b = 0; b < MAX_BURSTS; b++) {
    if (bActive[b] == 1) {
      var d = abs(pct - bCenter[b])
      var ringDist = abs(d - bRadius[b] * 0.55)
      var width = 0.045 + bRadius[b] * 0.45
      if (ringDist < width) {
        var shape = pow(1 - ringDist / width, 1.8) * pow(bLife[b], 1.2)
        if (shape > burstV) {
          burstH = bHue[b]
          burstW = bWhite[b] * pow(bLife[b], 1.5)
        }
        burstV = min(1, burstV + shape)
      }
    }
  }

  var bv = bgV[index]
  if (burstV > bv * 0.75 && burstV > 0.01) {
    var sat = clamp(1.0 - burstW * pow(burstV, 1.5) * 0.85, 0.05, 1)
    hsv(burstH, sat, pow(clamp(burstV, 0, 1), 1.45))
  } else if (bv > 0.008) {
    hsv(bgH[index], 0.92, pow(bv, 1.7))
  } else {
    hsv(0, 0, 0)
  }
}
