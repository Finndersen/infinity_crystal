/*
  35 - Crystal - Ascending Rings (Refracting Portal Rings) [Chill / Showcase]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Sculpted floating rings of light climbing endlessly through the mirrored crystal:
  - Crisp luminous rings rise from the pedestal base through dark obsidian mirror glass
  - At the 75cm crown girdle (CROWN), each ring refracts with a brief prismatic shimmer
    and subtly accelerates as it pinches into the top 31cm diamond crown
  - Reaching the apex tip (1.0), each ring collapses into a pinpoint star flash and sends
    a delicate, dim harmonic echo rippling back down through the crown
  - Optional fine stardust wake trails softly behind each ascending ring.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.45        // ring climb speed
var ringDensity = 0.50  // spacing / number of simultaneous rings
var ringWidth = 0.40    // razor-thin laser ring -> plush halo ring
var palettePos = 0.0    // manual hue offset
var autoPalette = 1     // ON by default for smoothly drifting jewel ring hues
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderRingDensity(v) { ringDensity = clamp(v, 0, 1) }
export function sliderRingWidth(v) { ringWidth = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

// Up to 7 simultaneous ascending rings
var MAX_RINGS = 7
var rActive = array(MAX_RINGS)
var rPos = array(MAX_RINGS)
var rHue = array(MAX_RINGS)
var rStr = array(MAX_RINGS)
var rRefracted = array(MAX_RINGS) // 1 once ring has passed through the 75cm girdle lens
for (var i = 0; i < MAX_RINGS; i++) rActive[i] = 0

// Up to 3 subtle descending harmonic echo rings rebounding down from the apex
var MAX_ECHOES = 3
var eActive = array(MAX_ECHOES)
var ePos = array(MAX_ECHOES)
var eHue = array(MAX_ECHOES)
var eLife = array(MAX_ECHOES)
for (var e = 0; e < MAX_ECHOES; e++) eActive[e] = 0

// Subtle prism dust glints left in the wake of ascending rings
var sparkV = array(pixelCount)
var sparkH = array(pixelCount)
for (var p = 0; p < pixelCount; p++) { sparkV[p] = 0; sparkH[p] = 0 }

var spawnTimer = 0.1
var ringCount = 0
var girdleChime = 0
var girdleHue = 0.55
var apexFlash = 0
var apexHue = 0.85

function launchRing() {
  for (var i = 0; i < MAX_RINGS; i++) {
    if (rActive[i] == 0) {
      rActive[i] = 1
      rPos[i] = -0.04
      var baseH = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos
      // Step smoothly through harmonious jewel offsets on each consecutive ring
      rHue[i] = mod(baseH + ringCount * 0.13, 1)
      rStr[i] = 0.82 + random(0.18)
      rRefracted[i] = 0
      ringCount++
      return
    }
  }
}

function launchEcho(hue) {
  for (var e = 0; e < MAX_ECHOES; e++) {
    if (eActive[e] == 0) {
      eActive[e] = 1
      ePos[e] = 0.99
      eHue[e] = mod(hue + 0.16, 1)
      eLife[e] = 1.0
      return
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.015, 1)

  var baseSpd = 0.16 + speed * 0.62
  girdleChime = max(0, girdleChime - dt * 3.2)
  apexFlash = max(0, apexFlash - dt * 4.5)

  // Decay delicate wake sparkles
  var spDecay = pow(0.015, dt * 2.4)
  for (var p = 0; p < pixelCount; p++) {
    sparkV[p] *= spDecay
  }

  // Schedule new ascending rings cleanly spaced by density & speed
  spawnTimer -= dt
  if (spawnTimer <= 0) {
    launchRing()
    var spacing = mix(0.62, 0.17, ringDensity)
    spawnTimer = (spacing / max(baseSpd, 0.08)) * (0.88 + random(0.24))
  }

  // Advance ascending rings
  for (var i = 0; i < MAX_RINGS; i++) {
    if (rActive[i] == 1) {
      var prevP = rPos[i]
      // Smooth portal acceleration inside the narrowing top 31cm diamond crown
      var crownBoost = (rPos[i] > CROWN) ? (1.0 + ((rPos[i] - CROWN) / (1.0 - CROWN)) * 0.55) : 1.0
      rPos[i] += baseSpd * crownBoost * dt

      // Refract through the 75cm crown girdle lens!
      if (rRefracted[i] == 0 && rPos[i] >= CROWN && prevP < CROWN) {
        rRefracted[i] = 1
        rHue[i] = mod(rHue[i] + 0.12, 1)
        girdleChime = 0.85
        girdleHue = rHue[i]
      }

      // Drop occasional delicate stardust glint right behind the rising ring
      if (rPos[i] > 0.04 && rPos[i] < 0.96 && random(1) < dt * 7.5) {
        var sIdx = clamp(floor((rPos[i] - 0.025) * (pixelCount - 1)), 0, pixelCount - 1)
        if (0.55 > sparkV[sIdx]) {
          sparkV[sIdx] = 0.45 + random(0.35)
          sparkH[sIdx] = rHue[i]
        }
      }

      // Pinpoint implosion & harmonic echo when reaching the apex tip
      if (rPos[i] >= 1.02) {
        apexFlash = 1.0
        apexHue = rHue[i]
        launchEcho(rHue[i])
        rActive[i] = 0
      }
    }
  }

  // Advance delicate descending crown echoes
  for (var e = 0; e < MAX_ECHOES; e++) {
    if (eActive[e] == 1) {
      ePos[e] -= baseSpd * 0.65 * dt
      eLife[e] = max(0, eLife[e] - dt * (0.95 + speed * 0.85))
      if (eLife[e] <= 0.01 || ePos[e] < CROWN - 0.18) {
        eActive[e] = 0
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var halfW = mix(0.014, 0.060, ringWidth)

  var outV = 0
  var outH = 0.55
  var coreHit = 0

  // 1. Crisp ascending rings (bright pearlescent center + chromatic leading/trailing halo)
  for (var i = 0; i < MAX_RINGS; i++) {
    if (rActive[i] == 1) {
      var d = pct - rPos[i]
      // Slightly sharper leading edge, graceful trailing comet underside
      var w = (d >= 0) ? (halfW * 0.75) : (halfW * 1.45)
      var ad = abs(d)
      if (ad < w * 2.2) {
        var norm = ad / w
        var rv = exp(-norm * norm * 1.8) * rStr[i]
        if (rv > outV) {
          outH = mod(rHue[i] + (d / max(w, 0.01)) * 0.04, 1)
        }
        outV = min(1, outV + rv)
        if (ad < halfW * 0.42) {
          coreHit = max(coreHit, (1.0 - ad / (halfW * 0.42)) * rStr[i])
        }
      }
    }
  }

  // 2. Subtle descending harmonic echo rings rippling down from the apex
  for (var e = 0; e < MAX_ECHOES; e++) {
    if (eActive[e] == 1) {
      var de = abs(pct - ePos[e])
      var ew = halfW * 0.9
      if (de < ew * 2.0) {
        var ev = exp(-(de / ew) * (de / ew) * 2.2) * eLife[e] * 0.36
        if (ev > outV) outH = eHue[e]
        outV = min(1, outV + ev)
      }
    }
  }

  // 3. Brief prismatic shimmer at the 75cm crown girdle seam when a ring refracts through
  if (girdleChime > 0.02) {
    var dg = abs(pct - CROWN)
    if (dg < 0.045) {
      var gv = pow(1.0 - dg / 0.045, 2.2) * girdleChime * 0.55
      if (gv > outV) outH = girdleHue
      outV = min(1, outV + gv)
      coreHit = max(coreHit, gv * 0.7)
    }
  }

  // 4. Pinpoint diamond star flash at the apex tip (0.94..1.0)
  if (apexFlash > 0.02 && pct > 0.93) {
    var av = pow((pct - 0.93) / 0.07, 1.8) * apexFlash * 0.95
    if (av > outV) {
      outV = av
      outH = apexHue
      coreHit = max(coreHit, av)
    }
  }

  // 5. Delicate stardust glints trailing behind rings
  var sv = sparkV[index]
  if (sv > outV) {
    outV = sv
    outH = sparkH[index]
    coreHit = max(coreHit, sv * 0.45)
  }

  if (outV < 0.006) {
    hsv(0, 0, 0)
    return
  }

  var sat = clamp(0.95 - coreHit * 0.62, 0.16, 0.98)
  hsv(outH, sat, pow(clamp(outV, 0, 1), 1.55))
}
