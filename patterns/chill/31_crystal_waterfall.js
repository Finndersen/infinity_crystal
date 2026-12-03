/*
  31 - Crystal - Waterfall & Mist [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A serene glacial waterfall sculpted to your crystal's geometry:
  - Top 31cm diamond crown (75..106cm): sunlit glacial mountain stream sparkling
    gently as water gathers and spills over the 75cm waterfall crest
  - Lower 6-rib column (0..75cm): cascading icy-cyan & silver-white water ribbons
    falling steadily with sparkling foam streaks
  - Pedestal base (0..22%): soft, billowing cool-white mist & spray cloud rising
    gently from the plunge pool!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var flowSpeed = 0.55
var mistAmt = 0.65
var foamSparkle = 0.6
var autoPalette = 0      // OFF by default for crisp glacial cyan/white water; ON to drift
var paletteDrift = random(1)

export function sliderFlowSpeed(v) { flowSpeed = v }
export function sliderMist(v) { mistAmt = v }
export function sliderFoam(v) { foamSparkle = v }
export function toggleAutoPalette(v) { autoPalette = v }

var fallT = random(64)
var mistT = random(64)

// Individual cascading foam droplets & whitewater streaks falling from CROWN -> 0.0
var NUM_FOAM = 18
var fPos = array(NUM_FOAM)
var fVel = array(NUM_FOAM)
var fBright = array(NUM_FOAM)
for (var i = 0; i < NUM_FOAM; i++) {
  fPos[i] = random(CROWN)
  fVel[i] = 0.35 + random(0.65)
  fBright[i] = 0.45 + random(0.55)
}

var foamV = array(pixelCount)
for (var p = 0; p < pixelCount; p++) foamV[p] = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  var spd = 0.4 + flowSpeed * 1.4
  fallT = mod(fallT + dt * 1.65 * spd, 256)
  mistT = mod(mistT + dt * 0.42 * spd, 256)

  var decay = pow(0.015, dt * (3.0 + flowSpeed * 2.5))
  for (var p = 0; p < pixelCount; p++) foamV[p] *= decay

  // Advance cascading whitewater foam droplets from the 75cm lip down to the plunge pool
  for (var i = 0; i < NUM_FOAM; i++) {
    var prevP = fPos[i]
    fPos[i] -= fVel[i] * spd * dt
    if (fPos[i] <= 0.02) {
      fPos[i] = CROWN + random(0.04)
      fVel[i] = 0.35 + random(0.65)
      fBright[i] = 0.45 + random(0.55)
    } else {
      var i0 = clamp(floor(min(prevP, fPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(max(prevP, fPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = i0; k <= i1; k++) {
        var v = fBright[i] * foamSparkle
        if (v > foamV[k]) foamV[k] = v
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  var waterHue = mod(0.54 + shift, 1) // glacial cyan-azure
  var deepHue = mod(0.59 + shift, 1)  // deep mountain-river blue

  var outV = 0
  var outH = waterHue
  var outS = 0.78

  if (pct >= CROWN) {
    // --- TOP 31cm DIAMOND CROWN: Sunlit mountain stream gathering above the falls ---
    var crownU = (pct - CROWN) / (1.0 - CROWN)
    var s1 = 0.5 + 0.5 * perlin(pct * 5.0 + fallT * 0.45, mistT * 0.6, 1.4, 21)
    var crestGlow = pow(1.0 - crownU, 1.3) // brightest right at the 75cm waterfall lip
    outV = clamp((0.18 + 0.55 * pow(s1, 1.5)) * (0.35 + 0.65 * crestGlow), 0, 1)
    outH = mod(mix(waterHue, deepHue, crownU * 0.6), 1)
    outS = clamp(0.65 - pow(outV, 2.2) * 0.45, 0.12, 0.85)
  } else {
    // --- LOWER 6-RIB COLUMN: Cascading waterfall ribbons + whitewater foam ---
    var w1 = 0.5 + 0.5 * perlin(pct * 4.2 + fallT * 0.9, mistT * 0.5, 1.1, 13)
    var w2 = 0.5 + 0.5 * perlin(pct * 9.5 + fallT * 1.55, mistT * 0.9, 3.7, 37)
    var streamV = pow(w1 * 0.6 + w2 * 0.4, 1.8) * 0.62

    var fv = foamV[index]
    outV = clamp(max(streamV, fv), 0, 1)
    outH = mod(mix(deepHue, waterHue, clamp(w1, 0, 1)), 1)
    // Foam crests gleam crisp white-silver; water body stays cool glacial cyan
    outS = clamp(0.84 - pow(fv, 1.5) * 0.78 - pow(streamV, 2.5) * 0.25, 0.05, 0.9)

    // --- PEDESTAL PLUNGE POOL MIST (0..24%): Soft billowing rising spray cloud ---
    if (mistAmt > 0.03 && pct < 0.25) {
      var mEdge = pow(1.0 - pct / 0.25, 1.4)
      var mBillow = 0.5 + 0.5 * perlin(pct * 6.5 - mistT * 0.85, mistT * 0.7, 2.5, 53)
      var mv = mEdge * (0.45 + 0.55 * mBillow) * mistAmt * 0.68
      if (mv > outV * 0.85) {
        outV = clamp(max(outV, mv), 0, 1)
        outH = waterHue
        // Soft misty pale-white spray
        outS = clamp(mix(outS, 0.16, mEdge * mistAmt * 0.85), 0.06, 0.9)
      }
    }
  }

  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  hsv(outH, outS, pow(clamp(outV, 0, 1), 1.5))
}
