/*
  40 - Crystal - Orbital Resonance (Keplerian Silk Journey) [Chill / Kinetic Art]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A trippy, constantly-evolving mathematical journey inspired by planetary resonances:
  - 6 glowing planets orbit a breathing central singularity at musical harmonic ratios
    (accelerating fast through the center like real gravity, slowing gently at the edges)
  - Silky comet ribbons braid in and out of symmetry, weaving shifting Lissajous knots
  - Whenever 3+ planets align at the center ("syzygy"), a luminous resonance shockwave
    blooms outward in both directions through the mirrored glass!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)

var speed = 0.48
var trailAmt = 0.65    // length of silky braided orbital trails
var palettePos = 0.0
var autoPalette = 1    // ON by default for an evolving cosmic journey
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderTrails(v) { trailAmt = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

var NUM_PLANETS = 6
var pPos = array(NUM_PLANETS)
var pHue = array(NUM_PLANETS)
var pAmp = array(NUM_PLANETS)
var pCycles = array(NUM_PLANETS)

// Musical harmonic orbital ratios over a 48-unit grand cycle (1:2:3:4:5:6 + gentle golden stagger)
pCycles[0] = 6;  pAmp[0] = 0.46
pCycles[1] = 8;  pAmp[1] = 0.40
pCycles[2] = 10; pAmp[2] = 0.34
pCycles[3] = 12; pAmp[3] = 0.27
pCycles[4] = 15; pAmp[4] = 0.21
pCycles[5] = 18; pAmp[5] = 0.14

var simT = random(48)
var centerPos = 0.50

// Silky braided trail buffer
var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixS = array(pixelCount)
for (var p = 0; p < pixelCount; p++) { pixV[p] = 0; pixH[p] = 0; pixS[p] = 1 }

// Syzygy (planetary alignment) outward resonance wave
var resRad = 1.0
var resLife = 0
var resHue = 0.55
var resCD = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.014, 1)

  var spd = 0.30 + speed * 1.35
  simT = mod(simT + dt * spd, 48.0)
  resCD = max(0, resCD - dt)

  // Slowly breathing singularity center (glides gently between 0.46 and 0.58)
  centerPos = 0.52 + 0.06 * sin((simT / 48.0) * PI2)

  // Silky trail decay controlled by sliderTrails
  var decayRate = mix(5.5, 1.35, trailAmt)
  var decay = pow(0.015, dt * decayRate)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
  }

  var baseH = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos
  var nearCenter = 0

  for (var i = 0; i < NUM_PLANETS; i++) {
    var prevP = pPos[i]
    var theta = (simT / 48.0) * pCycles[i] * PI2
    // Subtle eccentricity makes planets whip faster through the center and linger at turnarounds
    var orbit = sin(theta) + 0.18 * sin(theta * 2.0)
    pPos[i] = clamp(centerPos + pAmp[i] * orbit * 0.88, 0.03, 0.97)
    pHue[i] = mod(baseH + (i / NUM_PLANETS) * 0.58, 1)

    if (abs(pPos[i] - centerPos) < 0.055) nearCenter++

    // Paint continuous anti-aliased silk comet segment
    var i0 = clamp(floor(min(prevP, pPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
    var i1 = clamp(ceil(max(prevP, pPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
    if (abs(pPos[i] - prevP) > 0.25) { i0 = clamp(floor(pPos[i] * (pixelCount - 1)), 0, pixelCount - 1); i1 = i0 }
    for (var k = i0; k <= i1; k++) {
      var bright = 0.72 + (1.0 - abs(pPos[i] - centerPos) * 1.4) * 0.28
      if (bright > pixV[k]) {
        pixV[k] = clamp(bright, 0, 1)
        pixH[k] = pHue[i]
        pixS[k] = (abs(pPos[i] - centerPos) < 0.04) ? 0.25 : 0.94
      }
    }
  }

  // Syzygy alignment! When 3+ planets cross the singularity together -> bloom a resonance ring!
  if (nearCenter >= 3 && resCD <= 0) {
    resRad = 0.0
    resLife = 1.0
    resHue = mod(baseH + 0.50, 1)
    resCD = 1.8
  }
  if (resLife > 0) {
    resRad += dt * (0.45 + speed * 0.55)
    resLife = max(0, resLife - dt * 0.95)
  }
}

export function render(index) {
  var pct = index / pixelCount

  var outV = pixV[index]
  var outH = pixH[index]
  var outS = pixS[index]
  var coreHit = 0

  // Subtle breathing singularity heart at centerPos
  var dc = abs(pct - centerPos)
  if (dc < 0.035) {
    var cv = pow(1.0 - dc / 0.035, 2.2) * (0.35 + resLife * 0.65)
    if (cv > outV) {
      outV = cv
      outH = mod(resHue + 0.15, 1)
      outS = 0.45
    }
    coreHit = max(coreHit, cv * 0.8)
  }

  // Outward syzygy resonance ring (expands symmetrically in both directions from center!)
  if (resLife > 0.02) {
    var dr = abs(dc - resRad)
    if (dr < 0.055) {
      var rv = pow(1.0 - dr / 0.055, 2.0) * resLife * 0.85
      if (rv > outV) {
        outV = rv
        outH = resHue
        outS = 0.65
      }
      coreHit = max(coreHit, rv * 0.7)
    }
  }

  if (outV < 0.008) {
    hsv(0, 0, 0)
    return
  }

  var finalS = clamp(outS - coreHit * 0.55, 0.12, 0.98)
  hsv(outH, finalS, pow(clamp(outV, 0, 1), 1.55))
}
