/*
  30 - Crystal - Volcanic Eruption (Magma Vent & Lava Bombs) [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Dramatic living volcano choreographed to your crystal's geometry:
  - Calm phase: deep molten magma simmers at the pedestal base (0..30%) with slow
    glowing ash embers drifting up through dark volcanic obsidian glass
  - Pressure buildup: magma chamber swells & trembles hotter up the 6-rib chimney
  - Eruption: incandescent lava blasts up through the 75cm crown crater and launches
    glowing lava bombs that arc high in the top 31cm crown, cool from white-gold ->
    fiery orange -> deep crimson, and rain back down into darkness!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var eruptionRate = 0.55  // how frequently eruptions occur
var intensity = 0.65     // eruption height & lava bomb count
var emberGlow = 0.6      // simmering base magma & floating ash embers
var autoPalette = 0      // OFF by default for authentic molten lava; ON for arcane/plasma vents
var paletteDrift = random(1)

export function sliderEruptionRate(v) { eruptionRate = clamp(v, 0, 1) }
export function sliderIntensity(v) { intensity = clamp(v, 0, 1) }
export function sliderEmberGlow(v) { emberGlow = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

var magmaT = random(64)
var state = 0            // 0 = simmering, 1 = pressure surge up chimney, 2 = erupting & cooling
var stateT = 0
var nextEruptIn = 5.0
var curIntensity = 0.65  // per-eruption randomized intensity centered around the Intensity slider
var surgePos = 0.0
var craterFlash = 0

// Lava bombs ejected from the 75cm crater into the top 31cm crown and arcing back down
var MAX_BOMBS = 20
var bActive = array(MAX_BOMBS)
var bPos = array(MAX_BOMBS)
var bVel = array(MAX_BOMBS)
var bHeat = array(MAX_BOMBS)
for (var i = 0; i < MAX_BOMBS; i++) bActive[i] = 0

// Gentle rising volcanic ash embers during simmering phase
var NUM_ASH = 6
var aPos = array(NUM_ASH)
var aVel = array(NUM_ASH)
var aLife = array(NUM_ASH)
for (var a = 0; a < NUM_ASH; a++) {
  aPos[a] = random(0.85)
  aVel[a] = 0.06 + random(0.08)
  aLife[a] = random(1)
}

var lavaV = array(pixelCount)
var lavaHeat = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  lavaV[p] = 0
  lavaHeat[p] = 0
}

function launchLavaBombs() {
  craterFlash = 0.45 + curIntensity * 0.55
  var count = floor(4 + curIntensity * 16)
  var spawned = 0
  for (var i = 0; i < MAX_BOMBS; i++) {
    if (bActive[i] == 0 && spawned < count) {
      bActive[i] = 1
      bPos[i] = CROWN + random(0.06)
      // Eject upward into the top 31cm crown; height & energy vary with curIntensity
      bVel[i] = (0.16 + random(0.48)) * (0.50 + curIntensity * 0.72)
      bHeat[i] = 0.65 + curIntensity * 0.25 + random(0.10)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  magmaT = mod(magmaT + dt * 0.65, 256)
  stateT += dt
  craterFlash = max(0, craterFlash - dt * 2.8)

  // Decay lava trails smoothly (cooling from fiery orange into dark crimson obsidian)
  var trailDecay = pow(0.025, dt * 2.1)
  for (var p = 0; p < pixelCount; p++) {
    lavaV[p] *= trailDecay
    lavaHeat[p] *= pow(0.35, dt)
  }

  // State machine: simmering -> pressure surge -> crown eruption!
  if (state == 0) {
    nextEruptIn -= dt
    if (nextEruptIn <= 0) {
      state = 1
      stateT = 0
      surgePos = 0.12
      // Roll a per-eruption intensity centered around the slider (±0.32, with occasional big blast)
      var jitter = (random(1) - 0.5) * 0.64
      if (random(1) < 0.15) jitter += 0.22
      curIntensity = clamp(intensity + jitter, 0.12, 1.0)
    }
  } else if (state == 1) {
    // Incandescent magma surges up the 6-rib chimney toward the 75cm crater
    var prevS = surgePos
    surgePos += dt * (0.50 + curIntensity * 0.85)
    var i0 = clamp(floor(prevS * (pixelCount - 1)), 0, pixelCount - 1)
    var i1 = clamp(ceil(min(CROWN + 0.05, surgePos) * (pixelCount - 1)), 0, pixelCount - 1)
    var sv = 0.55 + curIntensity * 0.45
    for (var k = i0; k <= i1; k++) {
      lavaV[k] = sv
      lavaHeat[k] = sv
    }
    if (surgePos >= CROWN) {
      state = 2
      stateT = 0
      launchLavaBombs()
    }
  } else {
    // Eruption cools back to simmering after bombs fall
    if (stateT > 3.2) {
      state = 0
      stateT = 0
      nextEruptIn = mix(14.0, 3.2, eruptionRate) * (0.65 + random(0.7))
    }
  }

  // Advance ejected lava bombs (gravity pulls them back down as they cool)
  var grav = 0.42
  for (var i = 0; i < MAX_BOMBS; i++) {
    if (bActive[i] == 1) {
      var prevB = bPos[i]
      bVel[i] -= grav * dt
      bPos[i] += bVel[i] * dt
      bHeat[i] = max(0, bHeat[i] - dt * 0.32)

      if (bPos[i] > 0.99) {
        bPos[i] = 0.99
        bVel[i] = -abs(bVel[i]) * 0.35
      }
      if (bPos[i] <= 0.02 || bHeat[i] <= 0.03) {
        bActive[i] = 0
      } else {
        var b0 = clamp(floor(min(prevB, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
        var b1 = clamp(ceil(max(prevB, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
        for (var m = b0; m <= b1; m++) {
          if (bHeat[i] > lavaV[m]) {
            lavaV[m] = bHeat[i]
            lavaHeat[m] = bHeat[i]
          }
        }
      }
    }
  }

  // Subtle floating ash embers rising lazily from the magma base
  if (emberGlow > 0.05) {
    for (var a = 0; a < NUM_ASH; a++) {
      aPos[a] += aVel[a] * dt
      aLife[a] -= dt * 0.38
      if (aLife[a] <= 0 || aPos[a] > 0.96) {
        aPos[a] = 0.08 + random(0.18)
        aVel[a] = 0.05 + random(0.08)
        aLife[a] = 0.6 + random(0.7)
      } else {
        var aIdx = clamp(floor(aPos[a] * (pixelCount - 1)), 0, pixelCount - 1)
        var av = clamp(aLife[a], 0, 1) * emberGlow * 0.42
        if (av > lavaV[aIdx]) {
          lavaV[aIdx] = av
          lavaHeat[aIdx] = 0.35
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  // Simmering molten magma chamber at the pedestal base (0..28%)
  var baseV = 0
  var baseH = 0
  var chamberH = 0.24 + (state == 1 ? 0.14 : 0)
  if (pct < chamberH && emberGlow > 0.02) {
    var n = 0.5 + 0.5 * perlin(pct * 6.0 - magmaT * 0.4, magmaT * 0.6, 1.5, 29)
    var fade = pow(1.0 - pct / chamberH, 1.5)
    baseV = fade * (0.45 + 0.55 * n) * emberGlow * (state == 1 ? 1.0 : 0.72)
    baseH = clamp(fade * 0.8 + n * 0.25, 0, 1)
  }

  // Crater flash blooming inside the 75cm crown rim on eruption
  var cfV = 0
  if (craterFlash > 0.02) {
    var dC = abs(pct - (CROWN + 0.04))
    if (dC < 0.14) {
      cfV = pow(1.0 - dC / 0.14, 1.5) * craterFlash
    }
  }

  var lv = lavaV[index]
  var lh = lavaHeat[index]

  var outV = max(baseV, max(lv, cfV))
  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  var heat = (cfV >= lv && cfV >= baseV) ? 1.0 : ((lv >= baseV) ? lh : baseH)
  // Molten lava blackbody palette: deep crimson (0.0) -> fiery orange (0.045) -> hot amber-gold (0.095)
  var hue = mod(mix(0.0, 0.095, pow(clamp(heat, 0, 1), 1.4)) + shift, 1)
  var sat = clamp(1.0 - pow(clamp(heat, 0, 1), 3.6) * 0.58 - cfV * 0.45, 0.12, 1)

  hsv(hue, sat, pow(clamp(outV, 0, 1), 1.5))
}
