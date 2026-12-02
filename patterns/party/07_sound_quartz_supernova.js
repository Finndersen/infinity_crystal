/*
  07 - Sound: Quartz Breakdown -> Supernova [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Hovers in moody, sparkling Diamond Quartz during quiet breakdowns—then every
  kick drum launches a big bright ascending white-to-magenta shockwave from the
  base up all 6 seams, pinching into a supernova jewel at the apex tip before
  evaporating back into dark diamond dust.
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.6
var waveSpeed = 0.55
var idleGlow = 0.45

export function sliderSensitivity(v) { sensitivity = v }
export function sliderWaveSpeed(v) { waveSpeed = 0.25 + v * 0.75 }
export function sliderIdleGlow(v) { idleGlow = v }

// Scale-free self-normalizing bass kick detector (volume-independent!)
var bassAvg = 0.0005
var cooldown = 0

// Up to 5 simultaneous ascending shockwaves
var MAX_WAVES = 5
var wActive = array(MAX_WAVES)
var wPos = array(MAX_WAVES)
var wEnergy = array(MAX_WAVES)
var wHue = array(MAX_WAVES)

// Ambient diamond dust sparkles for quiet breakdowns
var NUM_DUST = 26
var dIdx = array(NUM_DUST)
var dPhase = array(NUM_DUST)
var dRate = array(NUM_DUST)
var dustV = array(pixelCount)

var apexBurst = 0
var hueCycle = 0

for (var w = 0; w < MAX_WAVES; w++) wActive[w] = 0
for (var d = 0; d < NUM_DUST; d++) {
  dIdx[d] = floor(random(pixelCount))
  dPhase[d] = random(1)
  dRate[d] = 0.25 + random(0.55)
}

function launchWave(strength) {
  for (var w = 0; w < MAX_WAVES; w++) {
    if (wActive[w] == 0) {
      wActive[w] = 1
      wPos[w] = -0.04
      wEnergy[w] = clamp(strength, 0.65, 1.0)
      hueCycle = mod(hueCycle + 0.37, 1)
      wHue[w] = (hueCycle < 0.4) ? 0.89 : ((hueCycle < 0.75) ? 0.53 : 0.76)
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  cooldown = max(0, cooldown - dt)
  apexBurst = max(0, apexBurst - dt * 3.0)

  var bassSum = 0
  if (light != -1) {
    for (var b = 0; b < 5; b++) bassSum += frequencyData[b]
  } else {
    var d = time(0.025)
    bassSum = pow(wave(d), 8) * 0.04
  }

  // Scale-free self-normalizing kick detector (same reliable engine as Frequency Fountain)
  var ratioThresh = mix(1.85, 1.14, sensitivity)
  var minFloor = mix(0.0012, 0.00015, sensitivity)
  var bassRatio = bassSum / max(bassAvg, minFloor)

  if (bassRatio > ratioThresh && bassSum > minFloor && cooldown <= 0) {
    launchWave(clamp(0.65 + (bassRatio - 1.0) * 0.65, 0.65, 1.0))
    cooldown = 0.14
  }
  bassAvg = mix(bassAvg, bassSum, clamp(dt * 2.5, 0.015, 0.25))

  // Advance shockwaves upward from base -> apex
  var spd = 0.8 + waveSpeed * 1.9
  for (var w = 0; w < MAX_WAVES; w++) {
    if (wActive[w] == 1) {
      var prevP = wPos[w]
      wPos[w] += spd * dt
      if (wPos[w] >= 1.0 && prevP < 1.0) {
        apexBurst = min(1, apexBurst + wEnergy[w] * 0.95)
      }
      if (wPos[w] > 1.28) {
        wActive[w] = 0
      }
    }
  }

  // Update quiet diamond quartz dust
  for (var p = 0; p < pixelCount; p++) dustV[p] = 0
  for (var d = 0; d < NUM_DUST; d++) {
    dPhase[d] += dRate[d] * dt
    if (dPhase[d] >= 1) {
      dPhase[d] = 0
      dIdx[d] = floor(random(pixelCount))
    }
    var dv = pow(sin(dPhase[d] * PI), 2.5) * idleGlow
    var idx = clamp(dIdx[d], 0, pixelCount - 1)
    if (dv > dustV[idx]) dustV[idx] = dv
  }
}

export function render(index) {
  var pct = index / pixelCount

  var waveV = 0
  var waveH = 0.89
  var coreV = 0

  for (var w = 0; w < MAX_WAVES; w++) {
    if (wActive[w] == 1) {
      var dist = pct - wPos[w]
      // Bold leading flash (+0.05) + rich glowing trailing wake (-0.28)
      var shape = 0
      if (dist >= 0 && dist < 0.05) {
        shape = 1 - dist / 0.05
      } else if (dist < 0 && dist > -0.28) {
        shape = pow(1 + dist / 0.28, 2.0)
      }
      shape *= wEnergy[w]
      if (shape > waveV) {
        waveH = wHue[w]
      }
      waveV = min(1, waveV + shape)
      if (abs(dist) < 0.035) {
        coreV = min(1, coreV + (1 - abs(dist) / 0.035) * wEnergy[w])
      }
    }
  }

  // Apex pinch supernova bloom near tip (pct > 0.76)
  var apexV = 0
  if (apexBurst > 0.01 && pct > 0.76) {
    apexV = pow((pct - 0.76) / 0.24, 1.8) * apexBurst
  }

  var totalWave = clamp(waveV + apexV, 0, 1)
  var dv = dustV[index]

  if (totalWave > dv) {
    var sat = clamp(1.0 - coreV * 0.88 - apexV * 0.9, 0, 1)
    hsv(waveH, sat, pow(totalWave, 1.45))
  } else if (dv > 0.01) {
    hsv(0.66, 0.22 * (1 - dv * 0.5), pow(dv, 1.6))
  } else {
    hsv(0, 0, 0)
  }
}
