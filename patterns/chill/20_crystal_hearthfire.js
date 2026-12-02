/*
  20 - Crystal Hearthfire (Soothing Flickering Fire) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A warm, deeply soothing fireplace flame custom-tuned for your crystal:
  - Incandescent molten coals glowing at the pedestal (0.0)
  - Smooth, organically breathing Perlin flame tongues licking up the 6 lower ribs
  - Tiny warm embers detaching from the flame tips and drifting lazily upward
    into the dark 3-rib diamond crown before fading into smoked glass!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var flameHeight = 0.6
var flicker = 0.45
var fireTint = 0.0 // 0 = Classic Cozy Hearth (gold/amber/red), 0.5 = Sunset Opal Fire, 1 = Mystic Blue Flame
var autoPalette = 0 // off by default so Hearthfire starts as warm wood fire; toggle ON to drift palettes
var paletteDrift = random(1)

export function sliderHeight(v) { flameHeight = 0.25 + v * 0.75 }
export function sliderFlicker(v) { flicker = v }
export function sliderFireTint(v) { fireTint = v }
export function toggleAutoPalette(v) { autoPalette = v }

var flowT = 0
var draftT = 0
var breathT = 0

// Floating embers detaching from the flames and drifting up into the crown
var NUM_EMBERS = 8
var ePos = array(NUM_EMBERS)
var eVel = array(NUM_EMBERS)
var eLife = array(NUM_EMBERS)
var ePhase = array(NUM_EMBERS)
var emberV = array(pixelCount)

function spawnEmber(i, initial) {
  var tipH = 0.25 + flameHeight * 0.45
  ePos[i] = initial ? (tipH + random(0.45)) : (tipH * (0.65 + random(0.45)))
  eVel[i] = 0.06 + random(0.11)
  eLife[i] = 0.6 + random(0.9)
  ePhase[i] = random(1)
}

for (var i = 0; i < NUM_EMBERS; i++) {
  spawnEmber(i, 1)
}

function fireHue(heat) {
  var ft = autoPalette ? wave(paletteDrift + fireTint * 0.5) : fireTint
  // heat: 0 (cool outer tip) -> 1 (white-hot coal core)
  if (ft < 0.5) {
    var k = ft * 2
    // Classic Cozy Hearth: Deep Crimson (0.0) -> Fiery Orange (0.042) -> Warm Amber-Gold (0.085)
    var classicH = mix(0.0, 0.085, pow(heat, 1.85))
    // Sunset Hearth: Deep Rose/Magenta (0.91) -> Coral (0.02) -> Warm Amber (0.09)
    var sunsetH = mod(mix(0.90, 1.09, pow(heat, 1.35)), 1)
    return mod(mix(classicH, sunsetH, k), 1)
  } else {
    var k2 = (ft - 0.5) * 2
    var sunsetH2 = mod(mix(0.90, 1.12, pow(heat, 1.1)), 1)
    // Mystic Arcane Flame: Deep Violet (0.74) -> Cobalt (0.63) -> Electric Cyan (0.52)
    var blueH = mix(0.74, 0.52, pow(heat, 1.2))
    return mod(mix(sunsetH2, blueH, k2), 1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.011, 1)

  // Smooth upward flame motion & slow natural draft breathing
  var spd = 0.55 + flicker * 1.45
  flowT = mod(flowT + dt * (1.15 * spd), 256)
  draftT = mod(draftT + dt * (0.35 * spd), 256)
  breathT = mod(breathT + dt * 0.22, 1)

  // Update floating embers rising into the dark crown
  for (var p = 0; p < pixelCount; p++) emberV[p] = 0
  for (var i = 0; i < NUM_EMBERS; i++) {
    ePos[i] += eVel[i] * (0.7 + flicker * 0.7) * dt
    eLife[i] -= dt * 0.55
    ePhase[i] = mod(ePhase[i] + dt * 3.8, 1)

    if (eLife[i] <= 0 || ePos[i] > 0.99) {
      spawnEmber(i, 0)
    } else {
      var glow = clamp(eLife[i], 0, 1) * (0.45 + 0.55 * wave(ePhase[i]))
      var fIdx = ePos[i] * (pixelCount - 1)
      var i0 = clamp(floor(fIdx), 0, pixelCount - 1)
      var fracP = fIdx - i0
      var v0 = glow * (1 - fracP)
      var v1 = glow * fracP
      if (v0 > emberV[i0]) emberV[i0] = v0
      if (i0 + 1 < pixelCount && v1 > emberV[i0 + 1]) emberV[i0 + 1] = v1
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Slow organic flame breath (makes the hearth gently swell and settle)
  var breath = 0.88 + 0.16 * wave(breathT) + 0.08 * perlin(draftT, 1.5, 0.5, 7)
  var effHeight = clamp(flameHeight * breath, 0.2, 1.05)

  // Multi-octave rising Perlin turbulence for natural licking flame tongues
  var n1 = perlin(pct * 3.6 - flowT, draftT, 1.2, 11)
  var n2 = perlin(pct * 8.2 - flowT * 1.85, draftT * 1.6, 3.7, 29)
  var turb = n1 * 0.65 + n2 * (0.2 + flicker * 0.25)

  // Vertical heat gradient: hottest at pedestal coals (0.0), cooling smoothly up to effHeight
  var baseHeat = 1.0 - (pct / effHeight)
  var heat = clamp(baseHeat + turb * (0.35 + pct * 0.45), 0, 1)

  // Compact warm glowing coal bed right at the very bottom (pct < 0.05)
  if (pct < 0.05) {
    var coal = (1.0 - pct / 0.05) * 0.18
    heat = clamp(heat + coal, 0, 1)
  }

  var ev = emberV[index]
  if (ev > heat * 0.9 && ev > 0.02) {
    // Drifting glowing ember inside the dark upper diamond crown
    var eh = fireHue(0.35 + ev * 0.35)
    var es = clamp(0.98 - pow(ev, 3.0) * 0.22, 0.72, 1)
    hsv(eh, es, pow(clamp(ev, 0, 1), 1.5))
    return
  }

  if (heat < 0.02) {
    hsv(0, 0, 0)
    return
  }

  var h = fireHue(heat)
  // Keep flames deeply saturated red/orange; only a tiny subtle warm-gold core right at the base
  var baseFactor = 1.0 - clamp(pct / 0.10, 0, 1)
  var sat = clamp(1.0 - pow(heat, 5.0) * 0.22 * baseFactor, 0.76, 1)
  // Gamma-shaped brightness keeps flame tips deep velvety crimson against obsidian glass
  var v = pow(heat, 1.75)

  hsv(h, sat, v)
}
