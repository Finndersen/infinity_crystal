/*
  27 - Crystal - Lava Lamp (Thermal Metaball Wax) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  True thermal convection metaball lava lamp tailored to your crystal's geometry:
  - Heated molten wax pool glows warmly at the pedestal base (0.0)
  - 6 buoyant wax globs warm up at the base, detach, and float lazily upward —
    organically stretching, merging, and splitting apart via smooth metaball fields!
  - Inside the cooler top 31cm diamond crown (75..106cm), globs slowly cool,
    deepen in color, stall gracefully, and drift back down to rejoin the base pool
  - Crisp glossy contrast against dark tinted liquid makes reflections look deep & sculptural!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.45
var blobSize = 0.55
var liquidGlow = 0.25    // 0 = pure obsidian dark glass, 1 = rich moody tinted liquid
var palettePos = 0.0     // 0 = Classic Lava (orange/crimson in violet), 0.33 = Magenta/Blue, 0.66 = Cyan/Indigo, 1 = Emerald/Violet
var autoPalette = 0      // OFF by default for classic warm lava-lamp mood; toggle ON to drift colorways
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = v }
export function sliderBlobSize(v) { blobSize = v }
export function sliderLiquidGlow(v) { liquidGlow = v }
export function sliderPalette(v) { palettePos = v }
export function toggleAutoPalette(v) { autoPalette = v }

// 6 thermal convection wax globs
var NUM_BLOBS = 6
var bPos = array(NUM_BLOBS)
var bVel = array(NUM_BLOBS)
var bTemp = array(NUM_BLOBS) // 0 = cool (sinks), 1 = hot (rises)
var bRad = array(NUM_BLOBS)
var bPhase = array(NUM_BLOBS)

for (var i = 0; i < NUM_BLOBS; i++) {
  bPos[i] = 0.08 + (i / NUM_BLOBS) * 0.78 + random(0.06)
  bVel[i] = (random(1) - 0.5) * 0.04
  bTemp[i] = (i % 2 == 0) ? (0.65 + random(0.3)) : (0.1 + random(0.3))
  bRad[i] = 0.045 + random(0.045)
  bPhase[i] = random(1)
}

var poolPhase = random(1)

// Returns [waxHotHue, waxCoolHue, liquidHue] smoothly across 4 classic lava-lamp colorways
var curWaxHot = 0.06
var curWaxCool = 0.97
var curLiqHue = 0.72

function updateColors() {
  var p = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos
  if (p < 0.333) {
    var k = p * 3.0
    // Classic Retro Lava (Crimson -> Fiery Orange/Gold in Deep Violet) -> Neon Orchid (Violet -> Hot Pink in Midnight Blue)
    curWaxCool = mix(-0.02, -0.20, k)
    curWaxHot = mix(0.08, -0.06, k)
    curLiqHue = mod(mix(0.74, 0.65, k), 1)
  } else if (p < 0.666) {
    var k2 = (p - 0.333) * 3.0
    // Neon Orchid -> Bioluminescent Aqua (Cobalt -> Electric Cyan in Deep Indigo)
    curWaxCool = mix(0.80, 0.60, k2)
    curWaxHot = mix(0.94, 0.48, k2)
    curLiqHue = mod(mix(0.65, 0.72, k2), 1)
  } else {
    var k3 = (p - 0.666) * 3.0
    // Bioluminescent Aqua -> Acid Emerald -> back to Classic Retro Lava
    curWaxCool = mix(0.60, 0.98, k3)
    curWaxHot = mix(0.48, 1.08, k3)
    curLiqHue = mod(mix(0.72, 0.74, k3), 1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)
  updateColors()

  var spd = 0.35 + speed * 1.45
  poolPhase = mod(poolPhase + dt * 0.14 * spd, 1)

  // Thermal convection physics for each wax glob
  for (var i = 0; i < NUM_BLOBS; i++) {
    bPhase[i] = mod(bPhase[i] + dt * (0.12 + i * 0.025) * spd, 1)

    // Pedestal heater warms globs near the base (0..0.20)
    if (bPos[i] < 0.22) {
      var heatRate = (1.0 - bPos[i] / 0.22) * 0.26 * spd
      bTemp[i] = min(1.0, bTemp[i] + heatRate * dt)
    }
    // Top 31cm diamond crown acts as the cooling chamber (CROWN..1.0)
    if (bPos[i] > CROWN - 0.08) {
      var coolU = clamp((bPos[i] - (CROWN - 0.08)) / (1.0 - (CROWN - 0.08)), 0, 1)
      var coolRate = (0.12 + coolU * 0.30) * spd
      bTemp[i] = max(0.0, bTemp[i] - coolRate * dt)
    }

    // Buoyancy force: hot wax rises, cool wax sinks, gentle viscous drag keeps motion syrupy!
    var buoyancy = (bTemp[i] - 0.48) * 0.16 * spd
    bVel[i] += buoyancy * dt
    // Viscous liquid drag (heavy, syrupy lava lamp feel)
    var visc = pow(0.22, dt * (0.7 + speed * 0.5))
    bVel[i] *= visc
    bPos[i] += bVel[i] * dt

    // Soft elastic containment at pedestal base & apex tip
    if (bPos[i] < 0.03) {
      bPos[i] = 0.03
      bVel[i] = abs(bVel[i]) * 0.25
    } else if (bPos[i] > 0.94) {
      bPos[i] = 0.94
      bVel[i] = -abs(bVel[i]) * 0.25
      bTemp[i] = max(0.0, bTemp[i] - 0.15 * dt)
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var sizeMul = 0.65 + blobSize * 0.85

  // Compute smooth 1D metaball wax field + heat-weighted average temperature
  var field = 0
  var tempAcc = 0

  // Base molten wax pool gently breathing at the pedestal heater (0..0.11)
  var poolH = (0.065 + 0.025 * wave(poolPhase)) * (0.75 + blobSize * 0.45)
  if (pct < poolH * 1.8) {
    var dp = max(0, pct - poolH * 0.45)
    var pf = (poolH * poolH) / (dp * dp + 0.0018)
    field += pf * 0.65
    tempAcc += pf * 0.65 * 0.95
  }

  // Sum all 6 buoyant wax globs (metaball math makes nearby globs stretch & merge seamlessly!)
  for (var i = 0; i < NUM_BLOBS; i++) {
    var r = bRad[i] * sizeMul * (0.88 + 0.12 * wave(bPhase[i]))
    var d = pct - bPos[i]
    var contrib = (r * r) / (d * d + 0.0014)
    field += contrib
    tempAcc += contrib * bTemp[i]
  }

  // Smooth wax surface threshold (gives crisp glossy meniscus edges like real molten wax!)
  var waxMask = clamp((field - 0.72) / 0.85, 0, 1)

  if (waxMask > 0.02) {
    var localTemp = clamp(tempAcc / max(field, 0.001), 0, 1)
    // Smooth internal glow: warm luminous core, deeply saturated glossy outer edge
    var coreGlow = clamp((field - 1.0) / 2.2, 0, 1)
    var h = mod(mix(curWaxCool, curWaxHot, localTemp * 0.75 + coreGlow * 0.25), 1)
    var s = clamp(0.98 - pow(coreGlow, 2.2) * 0.36 * localTemp, 0.52, 1)
    var v = clamp(pow(waxMask, 1.35) * (0.72 + coreGlow * 0.28), 0, 1)
    hsv(h, s, pow(v, 1.45))
    return
  }

  // Moody tinted lava-lamp liquid backdrop (scales cleanly down to pure dark glass at liquidGlow = 0)
  if (liquidGlow > 0.02) {
    // Subtle vertical lamp illumination: slightly warmer near pedestal bulb, deeper toward crown
    var lampGrad = 0.35 + 0.65 * pow(1.0 - pct, 1.3)
    var liqV = liquidGlow * 0.22 * lampGrad
    if (liqV > 0.006) {
      hsv(curLiqHue, 0.92, pow(liqV, 1.5))
      return
    }
  }

  hsv(0, 0, 0)
}
