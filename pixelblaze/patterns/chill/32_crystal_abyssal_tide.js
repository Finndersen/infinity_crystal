/*
  32 - Crystal - Abyssal Tide (Ocean Surface Waves & Deep Bioluminescence) [Chill / Nature]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Two layered marine worlds sculpted to your crystal's geometry:
  - Top Surface Zone (around the 75cm crown -> 106cm): gently rolling moonlit ocean
    waves bobbing & cresting with crisp white sea-foam and turquoise surface shimmer
  - Deep Abyss Underneath (0..75cm): vast, dark midnight-blue ocean depths filled with
    drifting electric-cyan bioluminescent plankton that awaken and sparkle brightly
    whenever a wave swells overhead!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var waveSpeed = 0.45
var bioDensity = 0.65    // density & brightness of deep-sea bioluminescent plankton
var oceanDepth = 0.5     // deep midnight-blue underwater ambient glow
var autoPalette = 0      // OFF by default for authentic deep ocean & cyan bioluminescence; ON to drift
var paletteDrift = random(1)

export function sliderWaveSpeed(v) { waveSpeed = v }
export function sliderBiolum(v) { bioDensity = v }
export function sliderDepthGlow(v) { oceanDepth = v }
export function toggleAutoPalette(v) { autoPalette = v }

var surfT = random(64)
var swellT = random(64)
var surfaceLevel = CROWN + 0.08 // live bobbing ocean surface height inside the crown!
var waveEnergy = 0.5            // 0..1 swell crest strength (excites bioluminescence below)

// 22 drifting deep-sea bioluminescent plankton sparkles confined strictly below the waves
var MAX_BIO = 22
var bPos = array(MAX_BIO)
var bVel = array(MAX_BIO)
var bPhase = array(MAX_BIO)
var bRate = array(MAX_BIO)
var bHueOff = array(MAX_BIO)
var bioV = array(pixelCount)
var bioH = array(pixelCount)

function resetPlankton(i) {
  bPos[i] = 0.03 + random(CROWN - 0.05)
  bVel[i] = (random(1) - 0.5) * 0.035
  bPhase[i] = 0
  bRate[i] = 0.22 + random(0.48)
  bHueOff[i] = (random(1) - 0.5) * 0.07 // electric cyan <-> aqua-emerald plankton tint
}

for (var i = 0; i < MAX_BIO; i++) {
  resetPlankton(i)
  bPhase[i] = random(1)
}
for (var p = 0; p < pixelCount; p++) {
  bioV[p] = 0
  bioH[p] = 0.50
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  var spd = 0.35 + waveSpeed * 1.35
  surfT = mod(surfT + dt * 0.45 * spd, 256)
  swellT = mod(swellT + dt * 0.22 * spd, 256)

  // Gently bobbing ocean surface right inside the top 31cm diamond crown (0.72..0.94)
  var w1 = sin(surfT * 1.3)
  var w2 = perlin(swellT, 1.4, 0.6, 17)
  var swell = clamp(0.5 + w1 * 0.32 + w2 * 0.35, 0, 1)
  surfaceLevel = mix(CROWN + 0.02, 0.94, swell)
  waveEnergy = swell

  // Update drifting deep-sea bioluminescent plankton underneath the waves
  for (var p = 0; p < pixelCount; p++) bioV[p] = 0
  var activeBio = floor(6 + bioDensity * (MAX_BIO - 6))
  for (var i = 0; i < activeBio; i++) {
    bPhase[i] += bRate[i] * (0.7 + waveEnergy * 0.7) * dt
    bPos[i] += bVel[i] * dt
    if (bPhase[i] >= 1.0 || bPos[i] < 0.02 || bPos[i] > CROWN) {
      resetPlankton(i)
    } else {
      // Smooth bioluminescent pulse (brighter when an ocean wave swells overhead!)
      var env = pow(sin(bPhase[i] * PI), 2.5) * (0.45 + waveEnergy * 0.55)
      var idx = clamp(floor(bPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
      if (env > bioV[idx]) {
        bioV[idx] = env
        bioH[idx] = bHueOff[i]
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  var abyssHue = mod(0.65 + shift, 1)   // deep midnight sapphire-blue
  var bioHue = mod(0.50 + shift, 1)     // electric bioluminescent cyan
  var surfHue = mod(0.54 + shift, 1)    // moonlit turquoise wave water

  // Above the bobbing ocean surface = pitch-black night sky (tiny air spray glint)
  if (pct > surfaceLevel + 0.04) {
    hsv(0, 0, 0)
    return
  }

  // --- OCEAN SURFACE WAVE CREST (bobbing right inside the top 31cm crown!) ---
  var dSurf = abs(pct - surfaceLevel)
  if (dSurf < 0.045) {
    var crest = pow(1.0 - dSurf / 0.045, 1.55)
    var foamShimmer = 0.78 + 0.22 * wave(pct * 18.0 - surfT * 2.5)
    var cv = clamp(crest * foamShimmer * (0.75 + waveEnergy * 0.25), 0, 1)
    // White-silver moonlit sea foam at the crest melting into turquoise water
    var cs = clamp(0.65 - pow(crest, 1.5) * 0.58, 0.06, 0.8)
    hsv(surfHue, cs, pow(cv, 1.4))
    return
  }

  // --- DEEP ABYSSAL OCEAN UNDERNEATH (0..surfaceLevel) ---
  // Subtle rippling underwater caustics + deep midnight-blue depth gradient
  var depthU = pct / max(surfaceLevel, 0.1) // 0 at abyss floor -> 1 just under wave surface
  var current = 0.5 + 0.5 * perlin(pct * 3.8, swellT * 0.65, 1.9, 43)
  var waterV = (0.06 + oceanDepth * 0.26) * (0.28 + 0.72 * pow(depthU, 1.3)) * (0.55 + 0.45 * current)

  // Electric-cyan bioluminescent plankton glowing sharply against the dark blue depths!
  var bv = bioV[index]
  if (bv > waterV * 0.9 && bv > 0.02) {
    var bh = mod(bioHue + bioH[index], 1)
    var bs = clamp(0.95 - pow(bv, 2.2) * 0.68, 0.15, 0.98)
    hsv(bh, bs, pow(clamp(bv, 0, 1), 1.45))
    return
  }

  if (waterV < 0.008) {
    hsv(0, 0, 0)
    return
  }

  var wh = mod(mix(abyssHue, surfHue, pow(depthU, 2.0) * 0.55), 1)
  hsv(wh, 0.92, pow(clamp(waterV, 0, 1), 1.55))
}
