/*
  28 - Crystal - Sandstorm (Desert Haboob & Swirling Silica) [Chill / Atmospheric]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A swirling desert sandstorm sculpted to your crystal's geometry:
  - Lower 6-rib column (0..75cm): heavy, rolling terracotta & ochre dust gusts surging
    and receding organically like a desert haboob sweeping off the dunes
  - Top 31cm diamond crown (75..106cm): lighter, sun-bleached golden dust haze thinning
    out into dark twilight sky
  - 24 individual fast-whipping sand grains catch the light with warm-white silica glints
    as wind gusts swell and eddy!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var windSpeed = 0.55
var dustDensity = 0.55
var silicaGlint = 0.65
var autoPalette = 0      // OFF by default for authentic desert ochre/terracotta/gold; ON for alien dust storms
var paletteDrift = random(1)

export function sliderWind(v) { windSpeed = v }
export function sliderDustDensity(v) { dustDensity = v }
export function sliderSparkle(v) { silicaGlint = v }
export function toggleAutoPalette(v) { autoPalette = v }

var gustT = random(64)
var windT = random(64)
var gustLevel = 0.45

// 24 individual swirling sand/silica grains whipped upward & eddying in wind gusts
var NUM_GRAINS = 24
var gPos = array(NUM_GRAINS)
var gVel = array(NUM_GRAINS)
var gBright = array(NUM_GRAINS)
var gGlint = array(NUM_GRAINS)
for (var i = 0; i < NUM_GRAINS; i++) {
  gPos[i] = random(1)
  gVel[i] = 0.25 + random(0.95)
  gBright[i] = 0.35 + random(0.65)
  gGlint[i] = random(1)
}

var grainV = array(pixelCount)
var grainW = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  grainV[p] = 0
  grainW[p] = 0
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.009, 1)

  // Slow organic wind-gust envelope (ebbs between gentle desert breeze and howling haboob)
  gustT = mod(gustT + dt * (0.08 + windSpeed * 0.16), 256)
  var rawGust = 0.5 + 0.5 * perlin(gustT, 2.1, 0.7, 31)
  gustLevel = clamp(0.18 + rawGust * (0.45 + windSpeed * 0.55), 0.12, 1.0)

  // Fast-sweeping dust sheet phase driven by live gust intensity
  windT = mod(windT + dt * (0.65 + windSpeed * 2.2) * (0.55 + gustLevel * 0.9), 256)

  // Decay sharp whipping sand streaks cleanly
  var decay = pow(0.008, dt * (3.5 + windSpeed * 3.0))
  for (var p = 0; p < pixelCount; p++) {
    grainV[p] *= decay
    grainW[p] *= decay
  }

  // Advance swirling sand & sunlit silica grains
  var activeGrains = floor(8 + dustDensity * (NUM_GRAINS - 8))
  var spdScale = (0.35 + windSpeed * 1.45) * (0.5 + gustLevel * 1.0)
  for (var i = 0; i < activeGrains; i++) {
    var prevP = gPos[i]
    // Turbulent wind eddy speed variation
    var eddy = 0.7 + 0.6 * perlin(gPos[i] * 4.0, windT * 0.4, i * 0.37, 13)
    gPos[i] += gVel[i] * spdScale * eddy * dt
    gGlint[i] = mod(gGlint[i] + dt * (4.0 + windSpeed * 7.0), 1)

    if (gPos[i] > 1.0) {
      gPos[i] = random(0.08)
      gVel[i] = 0.25 + random(0.95)
      gBright[i] = 0.35 + random(0.65)
    } else {
      var idx = clamp(floor(gPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
      var flash = pow(wave(gGlint[i]), 5.0) * silicaGlint
      var v = clamp(gBright[i] * (0.45 + gustLevel * 0.55) + flash * 0.55, 0, 1)
      if (v > grainV[idx]) {
        grainV[idx] = v
        grainW[idx] = flash
      }
      // Subtle short wind-streak tail
      var prevIdx = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
      if (prevIdx != idx && v * 0.5 > grainV[prevIdx]) {
        grainV[prevIdx] = v * 0.5
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? paletteDrift : 0

  // Multi-octave sweeping desert dust clouds (denser near dunes 0..75cm, thinning in crown)
  var d1 = 0.5 + 0.5 * perlin(pct * 3.4 - windT * 0.85, gustT * 0.7, 1.3, 19)
  var d2 = 0.5 + 0.5 * perlin(pct * 8.5 - windT * 1.65, gustT * 1.3, 4.1, 47)
  var dust = clamp(d1 * 0.65 + d2 * 0.35, 0, 1)

  // Vertical density profile: thick rolling wall in lower 75cm, lighter sun-bleached haze in top 31cm crown
  var heightFade = (pct < CROWN)
    ? (0.65 + 0.35 * (1.0 - pct / CROWN))
    : mix(0.62, 0.14, (pct - CROWN) / (1.0 - CROWN))

  // Sculpted contrast so dark desert shadows separate sweeping sand billows
  var dustV = pow(dust, 1.9) * heightFade * (0.18 + dustDensity * 0.52) * (0.45 + gustLevel * 0.65)

  var gv = grainV[index]
  var gw = grainW[index]

  var outV = clamp(max(dustV, gv), 0, 1)
  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  // Warm desert palette: deep burnt terracotta (0.03) -> warm ochre (0.075) -> sunlit pale sand gold (0.11)
  var sandHue = mod(mix(0.035, 0.105, clamp(dust * 0.55 + (pct / 1.0) * 0.45, 0, 1)) + shift, 1)
  // Sandy, dusty saturation (slightly softer/bleached in the upper crown & bright quartz glints!)
  var crownBleach = (pct >= CROWN) ? 0.16 : 0.0
  var outS = clamp(0.86 - crownBleach - gw * 0.78 - pow(dust, 2.5) * 0.14, 0.06, 0.92)

  hsv(sandHue, outS, pow(outV, 1.5))
}
