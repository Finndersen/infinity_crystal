/*
  19 - Sound: Chaos Dust (Sound-Reactive Firework Dust) [Party / High-Energy]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Chaotic, high-energy, sound-reactive evolution of "firework dust":
  - Quiet moments: dark obsidian glass with faint crackling embers
  - Bass kicks: erupt wild clusters of molten gold & hot magenta dust in the 6-rib body
  - Snares & mids: spray frantic electric cyan/violet/emerald glitter everywhere
  - Hi-hats & treble: pop razor-sharp white-hot diamond crackles inside the 3-rib crown
  - Heavy drops: full-crystal swirling firework-dust storm that snaps back to dark on breaks!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.0003

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var chaos = 0.65
var dustDecay = 0.45

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderChaos(v) { chaos = v }
export function sliderDecay(v) { dustDecay = v }

// Noise-gated auto-AGC + per-band unclamped transient detectors
var agcI = 45
var gain = 45
var avgEng = 0.08
var bassAvg = 0.05
var midAvg = 0.05
var trebAvg = 0.05

// High-density chaotic spark particle pool
var NUM_DUST = 32
var dActive = array(NUM_DUST)
var dPos = array(NUM_DUST)
var dVel = array(NUM_DUST)
var dLife = array(NUM_DUST)
var dHue = array(NUM_DUST)
var dFlicker = array(NUM_DUST)

// Direct per-pixel glittering dust & crackle buffer
var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixW = array(pixelCount)

for (var i = 0; i < NUM_DUST; i++) dActive[i] = 0
for (var p = 0; p < pixelCount; p++) {
  pixV[p] = 0
  pixH[p] = 0.6
  pixW[p] = 0
}

function spawnDustCluster(center, spread, count, baseHue, speedScale) {
  var spawned = 0
  for (var i = 0; i < NUM_DUST; i++) {
    if (dActive[i] == 0 && spawned < count) {
      dActive[i] = 1
      dPos[i] = clamp(center + (random(1) - 0.5) * spread, 0.01, 0.99)
      var dir = (random(1) < 0.5) ? 1 : -1
      dVel[i] = dir * (0.25 + random(1.1)) * speedScale
      dLife[i] = 0.35 + random(0.65)
      dHue[i] = mod(baseHue + (random(1) - 0.5) * 0.16, 1)
      dFlicker[i] = random(1)
      spawned++
    }
  }
}

function popRandomDust(minP, maxP, count, hue, whiteAmt, brightness) {
  for (var c = 0; c < count; c++) {
    var pct = minP + random(maxP - minP)
    var idx = clamp(floor(pct * (pixelCount - 1)), 0, pixelCount - 1)
    var v = brightness * (0.65 + random(0.35))
    if (v > pixV[idx]) {
      pixV[idx] = v
      pixH[idx] = mod(hue + (random(1) - 0.5) * 0.14, 1)
      pixW[idx] = max(pixW[idx], whiteAmt)
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)

  // Fast sparkling decay + random micro-crackle re-ignition on dying dust!
  var decayRate = mix(11.0, 2.8, dustDecay)
  var decay = pow(0.03, dt * decayRate * 0.5)
  var wDecay = pow(0.01, dt * 6.0)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixW[p] *= wDecay
    // Authentic firework-dust fizzle: dying pixels randomly crackle bright for 1 frame
    if (pixV[p] > 0.04 && pixV[p] < 0.45 && random(1) < (0.04 + chaos * 0.12)) {
      pixV[p] = min(1.0, pixV[p] * (1.8 + chaos * 1.2))
      pixW[p] = min(1.0, pixW[p] + 0.5)
    }
  }

  var bassRaw = 0
  var midRaw = 0
  var trebRaw = 0
  var engRaw = 0

  if (light != -1) {
    for (var b = 0; b < 5; b++) bassRaw += frequencyData[b]
    bassRaw *= 0.2
    for (var m = 5; m < 17; m++) midRaw += frequencyData[m]
    midRaw /= 12
    for (var t = 17; t < 32; t++) trebRaw += frequencyData[t]
    trebRaw /= 15
    engRaw = energyAverage
  } else {
    var d = time(0.025)
    bassRaw = pow(wave(d), 6) * 0.05
    midRaw = pow(wave(d * 2.5 + 0.3), 6) * 0.04
    trebRaw = pow(wave(d * 5 + 0.1), 8) * 0.04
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
  var trebVal = cleanTreb * scale * 2.3
  avgEng = mix(avgEng, clamp(engVal, 0, 1.5), clamp(dt * 2.5, 0.01, 0.3))

  var spdScale = 0.6 + chaos * 1.3

  // 1. Bass kick -> explosive hot magenta & gold dust cluster in lower 6-rib body
  if (bassVal > bassAvg * 1.2 + 0.035 && bassVal > 0.055) {
    var bHue = (random(1) < 0.55) ? 0.89 : 0.09
    var center = 0.08 + random(CROWN - 0.05)
    spawnDustCluster(center, 0.14, floor(4 + chaos * 5), bHue, spdScale)
    popRandomDust(0.0, CROWN + 0.1, floor(4 + chaos * 7), bHue, 0.75, clamp(bassVal, 0.65, 1.0))
  }
  bassAvg = mix(bassAvg, bassVal, clamp(dt * 2.8, 0.02, 0.25))

  // 2. Mids / snares -> chaotic electric cyan, violet & emerald scatter across full crystal
  if (midVal > midAvg * 1.2 + 0.03 && midVal > 0.05) {
    var mHue = (random(1) < 0.5) ? 0.52 : ((random(1) < 0.5) ? 0.75 : 0.38)
    spawnDustCluster(0.2 + random(0.65), 0.25, floor(3 + chaos * 5), mHue, spdScale * 1.2)
    popRandomDust(0.05, 0.98, floor(5 + chaos * 8), mHue, 0.55, clamp(midVal, 0.55, 1.0))
  }
  midAvg = mix(midAvg, midVal, clamp(dt * 3.0, 0.02, 0.25))

  // 3. Treble / hi-hats -> frantic diamond-white strobe crackles in the 3-rib crown
  if (trebVal > trebAvg * 1.22 + 0.03 && trebVal > 0.045) {
    popRandomDust(CROWN, 1.0, floor(4 + chaos * 9), 0.58, 0.98, clamp(trebVal, 0.6, 1.0))
  }
  trebAvg = mix(trebAvg, trebVal, clamp(dt * 3.2, 0.02, 0.25))

  // 4. Continuous high-energy storm during loud drops
  if (engVal > 0.45) {
    var stormCount = floor((engVal - 0.4) * (4 + chaos * 10))
    popRandomDust(0.0, 1.0, min(stormCount, 12), random(1), 0.6, clamp(engVal, 0.5, 1.0))
  }

  // Advance flying chaotic sparks with air drag + wild flicker
  var drag = pow(0.18, dt)
  for (var i = 0; i < NUM_DUST; i++) {
    if (dActive[i] == 1) {
      dVel[i] = dVel[i] * drag + (random(1) - 0.5) * chaos * 0.4 * dt
      dPos[i] += dVel[i] * dt
      dLife[i] -= dt * (0.9 + (1 - dustDecay) * 1.2)
      dFlicker[i] = mod(dFlicker[i] + dt * (9.0 + chaos * 14.0), 1)

      if (dLife[i] <= 0 || dPos[i] < 0 || dPos[i] > 1) {
        dActive[i] = 0
      } else {
        var idx = clamp(floor(dPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
        var flk = 0.35 + 0.65 * wave(dFlicker[i])
        var v = clamp(dLife[i] * 1.4, 0, 1) * flk
        if (v > pixV[idx]) {
          pixV[idx] = v
          pixH[idx] = dHue[i]
          pixW[idx] = max(pixW[idx], pow(v, 2.2) * 0.75)
        }
      }
    }
  }
}

export function render(index) {
  var v = pixV[index]
  if (v < 0.008) {
    hsv(0, 0, 0)
    return
  }
  var sat = clamp(1.0 - pixW[index] * 0.9, 0.03, 1)
  hsv(pixH[index], sat, pow(clamp(v, 0, 1), 1.45))
}
