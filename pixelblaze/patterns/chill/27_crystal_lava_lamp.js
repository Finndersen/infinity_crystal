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
var blobSize = 0.45
var liquidGlow = 0.22    // 0 = pure obsidian dark glass, 1 = rich moody tinted liquid
var palettePos = 0.0     // 0 = Classic Lava (deep ruby/amber in dark violet), 0.33 = Orchid/Indigo, 0.66 = Cyan/Cobalt, 1 = Emerald/Violet
var autoPalette = 0      // OFF by default for classic warm lava-lamp mood; toggle ON to drift colorways
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderBlobSize(v) { blobSize = clamp(v, 0, 1) }
export function sliderLiquidGlow(v) { liquidGlow = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

// 4 distinct thermal convection wax globs (cleanly separated so you see real floating blobs!)
var NUM_BLOBS = 4
var bPos = array(NUM_BLOBS)
var bVel = array(NUM_BLOBS)
var bTemp = array(NUM_BLOBS) // 0 = cool (sinks), 1 = hot (rises)
var bRad = array(NUM_BLOBS)
var bPhase = array(NUM_BLOBS)

for (var i = 0; i < NUM_BLOBS; i++) {
  bPos[i] = 0.12 + (i / NUM_BLOBS) * 0.76 + random(0.05)
  bVel[i] = (random(1) - 0.5) * 0.03
  bTemp[i] = (i % 2 == 0) ? (0.72 + random(0.25)) : (0.08 + random(0.22))
  bRad[i] = 0.038 + random(0.026)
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
    // Classic Retro Lava (Deep Ruby Crimson -> Rich Tangerine Amber in Dark Violet) -> Neon Orchid
    curWaxCool = mix(-0.02, -0.20, k)
    curWaxHot = mix(0.055, -0.06, k)
    curLiqHue = mod(mix(0.75, 0.65, k), 1)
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
  var sizeMul = 0.60 + blobSize * 0.75

  // Compute smooth 1D metaball wax field + heat-weighted average temperature
  var field = 0
  var tempAcc = 0

  // Compact molten wax pool gently breathing at the pedestal heater (0..0.08)
  var poolH = (0.048 + 0.018 * wave(poolPhase)) * (0.75 + blobSize * 0.40)
  if (pct < poolH * 2.0) {
    var dp = max(0, pct - poolH * 0.40)
    var pf = (poolH * poolH) / (dp * dp + 0.0012)
    field += pf * 0.75
    tempAcc += pf * 0.75 * 0.92
  }

  // Sum all 4 buoyant wax globs (metaball math makes nearby globs stretch & merge seamlessly!)
  for (var i = 0; i < NUM_BLOBS; i++) {
    var r = bRad[i] * sizeMul * (0.90 + 0.10 * wave(bPhase[i]))
    var d = pct - bPos[i]
    var contrib = (r * r) / (d * d + 0.0009)
    field += contrib
    tempAcc += contrib * bTemp[i]
  }

  // Crisp wax surface threshold (cleanly separates floating globs with dark liquid between them!)
  var waxMask = clamp((field - 1.15) / 0.75, 0, 1)

  if (waxMask > 0.02) {
    var localTemp = clamp(tempAcc / max(field, 0.001), 0, 1)
    // Rich, velvety, deeply saturated molten wax (zero white washout!)
    var coreGlow = clamp((field - 1.35) / 2.6, 0, 1)
    var h = mod(mix(curWaxCool, curWaxHot, localTemp * 0.65 + coreGlow * 0.35), 1)
    var s = clamp(1.0 - pow(coreGlow, 2.5) * 0.06, 0.93, 1.0)
    var v = clamp(pow(waxMask, 1.45) * (0.48 + coreGlow * 0.30), 0, 0.78)
    hsv(h, s, pow(v, 1.55))
    return
  }

  // Subtle deeply-saturated dark-violet lava-lamp liquid backdrop
  if (liquidGlow > 0.02) {
    var lampGrad = 0.30 + 0.70 * pow(1.0 - pct, 1.4)
    var liqV = liquidGlow * 0.15 * lampGrad
    if (liqV > 0.005) {
      hsv(curLiqHue, 1.0, pow(liqV, 1.6))
      return
    }
  }

  hsv(0, 0, 0)
}
