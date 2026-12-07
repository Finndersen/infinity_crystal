/*
  34 - Crystal - Bioluminescent Jellyfish (Pulsing Bell & Trailing Tentacles) [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Sculpted directly to the crystal's jellyfish silhouette:
  - Top 31cm Diamond Crown (75..106cm / CROWN..1.0): translucent bioluminescent jellyfish bell
    with asymmetric contraction pulses (crisp squeeze -> languid glide) and a glowing bell rim
  - Lower 75cm Body (0..CROWN): delicate undulating tentacles hanging down from the bell rim,
    carrying cascading bioluminescent ripple waves and drifting pinpoint cilia sparkles!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = jellyfish bell (31cm, ~50 LEDs)

var pulseSpeed = 0.45    // bell swim rhythm (slow deep-sea drift -> lively pulsing)
var tentacleGlow = 0.60  // brightness & reach of trailing tentacles
var palettePos = 0.0     // 0 = Electric Orchid/Cyan, 0.5 = Sea Nettle Amber/Rose, 1 = Crystal Aqua/Violet
var autoPalette = 0      // OFF by default for signature electric orchid/cyan moon-jelly look
var paletteDrift = random(1)

export function sliderPulseSpeed(v) { pulseSpeed = clamp(v, 0, 1) }
export function sliderTentacleGlow(v) { tentacleGlow = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

var swimT = random(64)
var bellPhase = 0        // 0..1 asymmetric swim stroke (0..0.32 contract, 0.32..1.0 glide)
var bellContract = 0     // 0..1 live contraction envelope
var rimFlare = 0         // 0..1 glowing rim flash at peak contraction

// Cascading bioluminescent pulses rippling down the tentacles from CROWN -> 0.0
var MAX_PULSES = 4
var pActive = array(MAX_PULSES)
var pPos = array(MAX_PULSES)
var pStr = array(MAX_PULSES)
for (var i = 0; i < MAX_PULSES; i++) pActive[i] = 0

// Delicate bioluminescent cilia sparkles drifting down the trailing tentacles
var NUM_SPARKS = 14
var sPos = array(NUM_SPARKS)
var sVel = array(NUM_SPARKS)
var sPhase = array(NUM_SPARKS)
var sRate = array(NUM_SPARKS)
for (var s = 0; s < NUM_SPARKS; s++) {
  sPos[s] = random(CROWN)
  sVel[s] = 0.03 + random(0.06)
  sPhase[s] = random(1)
  sRate[s] = 0.35 + random(0.65)
}
var sparkV = array(pixelCount)
for (var p = 0; p < pixelCount; p++) sparkV[p] = 0

var curBellHue = 0.84
var curRimHue = 0.54
var curTentHue = 0.72

function smoothstep(edge0, edge1, x) {
  var t = clamp((x - edge0) / max(edge1 - edge0, 0.0001), 0, 1)
  return t * t * (3 - 2 * t)
}

function updatePalette() {
  var p = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos
  if (p < 0.5) {
    var k = p * 2.0
    // Electric Orchid/Cyan Moon Jelly -> Warm Coral-Amber/Rose Sea Nettle
    curBellHue = mod(mix(0.84, 1.05, k), 1)
    curRimHue = mod(mix(0.54, 0.94, k), 1)
    curTentHue = mod(mix(0.72, 0.96, k), 1)
  } else {
    var k2 = (p - 0.5) * 2.0
    // Warm Sea Nettle -> Icy Aqua/Cobalt Crystal Jelly
    curBellHue = mod(mix(0.05, 0.48, k2), 1)
    curRimHue = mod(mix(-0.06, 0.56, k2), 1)
    curTentHue = mod(mix(-0.04, 0.64, k2), 1)
  }
}

function launchTentaclePulse(strength) {
  for (var i = 0; i < MAX_PULSES; i++) {
    if (pActive[i] == 0) {
      pActive[i] = 1
      pPos[i] = CROWN + 0.01
      pStr[i] = strength
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.007, 1)
  updatePalette()

  var rate = 0.14 + pulseSpeed * 0.28 // ~2.4s to 7s per graceful swim stroke
  swimT = mod(swimT + dt * (0.45 + pulseSpeed * 0.75), 256)

  var prevPhase = bellPhase
  bellPhase = mod(bellPhase + dt * rate, 1)

  // Asymmetric jellyfish swim stroke: crisp contraction (0..0.30) -> languid glide (0.30..1.0)
  if (bellPhase < 0.30) {
    var u = bellPhase / 0.30
    bellContract = sin(u * PI)
  } else {
    var g = (bellPhase - 0.30) / 0.70
    bellContract = 0.12 * pow(1.0 - g, 2.0)
  }

  // At peak contraction (phase crosses 0.22), flare the bell rim & send a pulse down the tentacles!
  if (prevPhase < 0.22 && bellPhase >= 0.22) {
    rimFlare = 1.0
    launchTentaclePulse(0.82 + random(0.18))
  }
  rimFlare = max(0, rimFlare - dt * (1.2 + pulseSpeed * 0.9))

  // Advance downward bioluminescent tentacle pulses (CROWN -> 0.0)
  var pSpd = 0.14 + pulseSpeed * 0.24
  for (var i = 0; i < MAX_PULSES; i++) {
    if (pActive[i] == 1) {
      pPos[i] -= pSpd * dt
      if (pPos[i] < -0.18) pActive[i] = 0
    }
  }

  // Update drifting bioluminescent cilia sparkles along the tentacles
  for (var p = 0; p < pixelCount; p++) sparkV[p] = 0
  for (var s = 0; s < NUM_SPARKS; s++) {
    sPos[s] -= sVel[s] * (0.55 + pulseSpeed * 0.85) * dt
    sPhase[s] = mod(sPhase[s] + sRate[s] * dt, 1)
    if (sPos[s] < 0.01) {
      sPos[s] = CROWN - random(0.06)
      sVel[s] = 0.03 + random(0.06)
    }
    var sv = pow(sin(sPhase[s] * PI), 3.0) * (0.45 + tentacleGlow * 0.55)
    var idx = clamp(floor(sPos[s] * (pixelCount - 1)), 0, pixelCount - 1)
    if (sv > sparkV[idx]) sparkV[idx] = sv
  }
}

export function render(index) {
  var pct = index / pixelCount

  if (pct >= CROWN) {
    // --- TOP 31cm DIAMOND CROWN (CROWN..1.0): Translucent Pulsing Jellyfish Bell ---
    var u = (pct - CROWN) / (1 - CROWN) // 0 at bell rim -> 1 at apex dome

    // Contraction wave sweeps down from apex (1.0) -> rim (0.0) during stroke
    var waveCenter = (bellPhase < 0.35) ? (1.0 - (bellPhase / 0.35)) : -0.4
    var dWave = abs(u - waveCenter)
    var strokeWave = exp(-dWave * dWave * 16.0) * bellContract

    // Translucent internal bioluminescent radial veins (soft Perlin shimmer)
    var veins = 0.5 + 0.5 * perlin(u * 4.2 + swimT * 0.35, swimT * 0.55, 1.7, 31)
    // Bell dome: brighter luminous rim at u=0, translucent glowing cap toward apex
    var rimMask = exp(-u * u * 26.0)
    var domeBody = (0.28 + 0.42 * (1.0 - smoothstep(0.15, 0.98, u))) * (0.65 + 0.35 * veins)

    var bellV = domeBody * (0.42 + bellContract * 0.45) + strokeWave * 0.58 + rimMask * (0.28 + rimFlare * 0.65)
    bellV = clamp(bellV, 0, 1)

    // Hue shifts from translucent orchid-violet dome -> electric cyan glowing rim
    var rimMix = clamp(rimMask * 0.85 + strokeWave * 0.55, 0, 1)
    var h = mod(mix(curBellHue, curRimHue, rimMix), 1)
    var s = clamp(0.88 - strokeWave * 0.35 - rimMask * rimFlare * 0.32, 0.30, 0.94)
    hsv(h, s, pow(bellV, 1.55))
    return
  }

  // --- LOWER 75cm BODY (0..CROWN): Structured Tapering Tentacles Suspended Above Dark Base ---
  var tU = pct / CROWN // 0 at pedestal base -> 1 at 75cm bell rim

  // Gentle anatomical thinning taper: brightest oral frills under the 75cm bell rim (tU ~ 1),
  // extending most of the way down and tapering softly to black just above the pedestal (tU <= 0.03)
  var tentEnv = pow(smoothstep(0.03, 0.92, tU), 1.05)
  if (tentEnv < 0.005) {
    hsv(0, 0, 0)
    return
  }

  // Soft undulating gossamer filament shimmer flowing lazily downward
  var flow1 = 0.5 + 0.5 * perlin(tU * 4.5 + swimT * 0.65, swimT * 0.32, 2.9, 67)
  var flow2 = 0.5 + 0.5 * perlin(tU * 9.0 + swimT * 1.10, swimT * 0.50, 5.1, 103)
  var filament = smoothstep(0.28, 0.82, flow1 * 0.65 + flow2 * 0.35)
  // Extra lush oral-arm glow right below the 75cm bell rim
  var frillGlow = pow(smoothstep(0.68, 1.0, tU), 2.0) * (0.20 + rimFlare * 0.32)
  var baseTentV = (filament * (0.14 + tentacleGlow * 0.28) + frillGlow) * tentEnv

  // Cascading downward bioluminescent pulse waves that thin & dim gracefully as they travel down
  var pulseV = 0
  for (var i = 0; i < MAX_PULSES; i++) {
    if (pActive[i] == 1) {
      var d = pct - pPos[i]
      // Crisp leading glow (-0.04) + trailing bioluminescent wake (+0.16 above)
      var sh = 0
      if (d <= 0 && d > -0.045) {
        sh = 1.0 + d / 0.045
      } else if (d > 0 && d < 0.16) {
        sh = pow(1.0 - d / 0.16, 1.8)
      }
      pulseV = min(1, pulseV + sh * pStr[i])
    }
  }
  pulseV *= (0.35 + tentacleGlow * 0.65) * pow(tentEnv, 0.65)

  // Delicate pinpoint cilia sparkles drifting down and fading cleanly before the base
  var spV = sparkV[index] * tentEnv

  var outV = clamp(baseTentV + pulseV * 0.85, 0, 1)
  var outH = mod(mix(curTentHue, curRimHue, clamp(pulseV * 0.85 + flow2 * 0.25, 0, 1)), 1)
  var outS = clamp(0.92 - pulseV * 0.35, 0.40, 0.96)

  if (spV > outV) {
    outV = clamp(spV, 0, 1)
    outH = curRimHue
    outS = clamp(0.45 - spV * 0.30, 0.10, 0.55)
  }

  if (outV < 0.006) {
    hsv(0, 0, 0)
    return
  }

  hsv(outH, outS, pow(outV, 1.6))
}
