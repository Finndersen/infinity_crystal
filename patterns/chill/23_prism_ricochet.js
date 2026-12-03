/*
  23 - Prism Ricochet (Bouncing Light Beams) [Chill / Kinetic Showpiece]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  High-contrast laser beams ricocheting between the pedestal base and diamond apex:
  - 2 to 4 crisp neon beams with glowing comet tails bounce cleanly off both ends
  - Base impact (0.0): warm compression flash & upward shockwave ring
  - Apex impact (1.0): white-hot diamond glint & glittering ricochet sparks in the top 31cm crown
  - Crown girdle (75cm / CROWN): subtle prismatic refraction glint as beams enter/exit the diamond
  - Mid-air collisions: opposing beams crossing each other ignite a white-hot flare & shock ring!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.5
var beamsSlider = 0.5 // maps to 2..4 active beams (default 3)
var tailLen = 0.55
var palettePos = 0.0
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = v }
export function sliderBeams(v) { beamsSlider = v }
export function sliderTail(v) { tailLen = v }
export function sliderPalette(v) { palettePos = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Up to 4 bouncing light beams with golden-ratio speed diversity so collisions keep evolving
var MAX_BEAMS = 4
var bPos = array(MAX_BEAMS)
var bPrevPos = array(MAX_BEAMS)
var bDir = array(MAX_BEAMS)
var bSpeedMul = array(MAX_BEAMS)
var bColorSlot = array(MAX_BEAMS) // 0, 1, or 2 within the curated palette

bPos[0] = 0.12; bDir[0] = 1;  bSpeedMul[0] = 1.00; bColorSlot[0] = 0
bPos[1] = 0.85; bDir[1] = -1; bSpeedMul[1] = 0.78; bColorSlot[1] = 1
bPos[2] = 0.48; bDir[2] = 1;  bSpeedMul[2] = 1.24; bColorSlot[2] = 2
bPos[3] = 0.62; bDir[3] = -1; bSpeedMul[3] = 0.91; bColorSlot[3] = 0

// End-bounce & crown-crossing flash state
var baseFlash = 0
var baseHue = 0.9
var apexFlash = 0
var apexHue = 0.52
var crownGlint = 0
var crownHue = 0.6

// Expanding shockwave rings (triggered on base bounce or mid-air beam collisions)
var MAX_RINGS = 4
var rActive = array(MAX_RINGS)
var rOrigin = array(MAX_RINGS)
var rDist = array(MAX_RINGS)
var rLife = array(MAX_RINGS)
var rHue = array(MAX_RINGS)
for (var r = 0; r < MAX_RINGS; r++) rActive[r] = 0

// Tiny glittering ricochet sparks sprayed from apex impacts & mid-air collisions
var MAX_SPARKS = 16
var sActive = array(MAX_SPARKS)
var sPos = array(MAX_SPARKS)
var sVel = array(MAX_SPARKS)
var sLife = array(MAX_SPARKS)
var sHue = array(MAX_SPARKS)
for (var s = 0; s < MAX_SPARKS; s++) sActive[s] = 0

// Per-pixel glowing comet trail buffer
var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixW = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  pixV[p] = 0
  pixH[p] = 0.55
  pixW[p] = 0
}

// Curated 3-color harmonious palette wheel (rotates smoothly with palettePos / autoPalette)
function beamHue(slot) {
  var base = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos
  // Triadic/split-complementary jewel spacing: Cyan / Magenta / Gold-Emerald style
  if (slot == 0) return mod(base + 0.52, 1)
  if (slot == 1) return mod(base + 0.91, 1)
  return mod(base + 0.14, 1)
}

function spawnRing(origin, hue, life) {
  var slot = 0
  var minL = 99
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 0) { slot = r; break }
    if (rLife[r] < minL) { minL = rLife[r]; slot = r }
  }
  rActive[slot] = 1
  rOrigin[slot] = origin
  rDist[slot] = 0.0
  rLife[slot] = life
  rHue[slot] = mod(hue, 1)
}

function spawnSparks(origin, dirBias, count, hue) {
  var spawned = 0
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 0 && spawned < count) {
      sActive[s] = 1
      sPos[s] = origin
      var d = (dirBias != 0) ? dirBias : ((spawned % 2 == 0) ? 1 : -1)
      sVel[s] = d * (0.14 + random(0.42))
      sLife[s] = 0.45 + random(0.45)
      sHue[s] = mod(hue + (random(1) - 0.5) * 0.08, 1)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.012, 1)

  baseFlash = max(0, baseFlash - dt * 4.2)
  apexFlash = max(0, apexFlash - dt * 4.8)
  crownGlint = max(0, crownGlint - dt * 6.0)

  // Smooth comet trail decay (short crisp darts <-> long luminous ribbons)
  var fadeRate = mix(13.0, 2.2, tailLen)
  var decay = pow(0.05, dt * fadeRate * 0.5)
  var wDecay = pow(0.01, dt * 4.5)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    pixW[p] *= wDecay
  }

  var activeBeams = clamp(floor(2 + beamsSlider * 2.99), 2, MAX_BEAMS)
  var baseVel = 0.28 + speed * 1.45

  // 1. Advance bouncing beams & paint continuous anti-aliased laser streaks
  for (var i = 0; i < activeBeams; i++) {
    var prevP = bPos[i]
    bPrevPos[i] = prevP
    var nextP = prevP + bDir[i] * baseVel * bSpeedMul[i] * dt
    var h = beamHue(bColorSlot[i])

    // Crown girdle (75cm) refraction glint when entering/exiting the top 31cm diamond
    if ((prevP < CROWN && nextP >= CROWN) || (prevP > CROWN && nextP <= CROWN)) {
      crownGlint = 0.85
      crownHue = h
    }

    // Bounce off Diamond Apex (1.0)
    if (nextP >= 1.0) {
      nextP = 1.0 - (nextP - 1.0)
      bDir[i] = -1
      bColorSlot[i] = (bColorSlot[i] + 1) % 3
      h = beamHue(bColorSlot[i])
      apexFlash = 1.0
      apexHue = h
      spawnSparks(0.99, -1, 4, h)
    }

    // Bounce off Pedestal Base (0.0)
    if (nextP <= 0.0) {
      nextP = -nextP
      bDir[i] = 1
      bColorSlot[i] = (bColorSlot[i] + 1) % 3
      h = beamHue(bColorSlot[i])
      baseFlash = 1.0
      baseHue = h
      spawnRing(0.0, h, 0.85)
    }

    bPos[i] = clamp(nextP, 0, 1)

    // Paint crisp beam head & continuous path (extra incandescent inside top 31cm crown)
    var i0 = clamp(floor(min(prevP, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
    var i1 = clamp(ceil(max(prevP, bPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
    var headW = (bPos[i] >= CROWN) ? 0.92 : 0.72
    for (var k = i0; k <= i1; k++) {
      pixV[k] = 1.0
      pixH[k] = h
      pixW[k] = max(pixW[k], headW)
    }
    // Slight 1-pixel leading glow so slow beams still look silky smooth
    var headIdx = clamp(floor(bPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
    if (headIdx + 1 < pixelCount && 0.75 > pixV[headIdx + 1]) {
      pixV[headIdx + 1] = 0.75
      pixH[headIdx + 1] = h
      pixW[headIdx + 1] = max(pixW[headIdx + 1], headW * 0.6)
    }
  }

  // 2. Detect mid-air opposing beam collisions -> white-hot interference flare + shock ring!
  for (var a = 0; a < activeBeams; a++) {
    for (var b = a + 1; b < activeBeams; b++) {
      if (bDir[a] != bDir[b]) {
        var prevDiff = bPrevPos[a] - bPrevPos[b]
        var curDiff = bPos[a] - bPos[b]
        if ((prevDiff <= 0 && curDiff >= 0) || (prevDiff >= 0 && curDiff <= 0)) {
          var midP = clamp((bPos[a] + bPos[b]) * 0.5, 0.04, 0.96)
          var colH = beamHue((bColorSlot[a] + bColorSlot[b]) % 3)
          spawnRing(midP, colH, 0.95)
          spawnSparks(midP, 0, 4, colH)
        }
      }
    }
  }

  // 3. Advance expanding shockwave rings
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      rDist[r] += (0.45 + speed * 0.65) * dt
      rLife[r] -= dt * 1.9
      if (rLife[r] <= 0 || rDist[r] > 0.65) rActive[r] = 0
    }
  }

  // 4. Advance glittering ricochet sparks
  var drag = pow(0.18, dt)
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 1) {
      sVel[s] = sVel[s] * drag
      sPos[s] += sVel[s] * dt
      sLife[s] -= dt
      if (sLife[s] <= 0 || sPos[s] < 0 || sPos[s] > 1) {
        sActive[s] = 0
      } else {
        var sIdx = clamp(floor(sPos[s] * (pixelCount - 1)), 0, pixelCount - 1)
        var sv = clamp(sLife[s] * 1.35, 0, 1)
        if (sv > pixV[sIdx]) {
          pixV[sIdx] = sv
          pixH[sIdx] = sHue[s]
          pixW[sIdx] = max(pixW[sIdx], sv * 0.65)
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var v = pixV[index]
  var h = pixH[index]
  var w = pixW[index]

  // Expanding shockwave rings from base bounces & mid-air beam collisions
  for (var r = 0; r < MAX_RINGS; r++) {
    if (rActive[r] == 1) {
      var d = abs(pct - rOrigin[r])
      var edge = abs(d - rDist[r])
      if (edge < 0.038) {
        var rv = pow(1 - edge / 0.038, 2.0) * rLife[r] * 0.9
        if (rv > v) { v = rv; h = rHue[r] }
        w = max(w, rv * 0.8)
      }
    }
  }

  // Pedestal base compression bounce flash (0.0..0.11)
  if (baseFlash > 0.02 && pct < 0.11) {
    var bv = pow(1 - pct / 0.11, 1.8) * baseFlash
    if (bv > v) { v = bv; h = baseHue }
    w = max(w, bv * 0.85)
  }

  // Diamond apex white-hot impact flash (0.90..1.0)
  if (apexFlash > 0.02 && pct > 0.90) {
    var av = pow((pct - 0.90) / 0.10, 1.6) * apexFlash
    if (av > v) { v = av; h = apexHue }
    w = max(w, av * 0.96)
  }

  // Subtle 75cm crown girdle refraction glint
  if (crownGlint > 0.02) {
    var dC = abs(pct - CROWN)
    if (dC < 0.032) {
      var cv = pow(1 - dC / 0.032, 2.2) * crownGlint * 0.72
      if (cv > v) { v = cv; h = crownHue }
      w = max(w, cv * 0.75)
    }
  }

  if (v < 0.008) {
    hsv(0, 0, 0)
    return
  }

  var sat = clamp(1.0 - w * 0.86, 0.05, 1)
  hsv(h, sat, pow(clamp(v, 0, 1), 1.5))
}
