/*
  39 - Crystal - Harmonic Wave Pendulum [Chill / Kinetic Art]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  A real-physics Wave Pendulum sculpture — completely unlike any other pattern:
  - 9 glowing liquid-gold, platinum, and sapphire orbs oscillate at slightly staggered
    harmonic frequencies (like a physical museum wave-pendulum!).
  - Starts in unified sync -> smoothly fans into a snake wave -> splits into 2, then 3
    counter-moving interlocking waves -> dissolves into shimmering polyrhythm -> then
    magically snaps back into perfect synchronized unison!
  - Crisp diamond-white glints flash wherever two counter-swinging orbs cross paths.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)

var speed = 0.50       // pendulum tempo
var orbCount = 0.75    // 5..9 coupled harmonic pendulum orbs
var palettePos = 0.0   // 0 = Liquid Gold/Sapphire, 0.33 = Mercury/Magenta, 0.66 = Emerald/Gold
var autoPalette = 0
var paletteDrift = random(1)

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderOrbs(v) { orbCount = clamp(v, 0, 1) }
export function sliderPalette(v) { palettePos = clamp(v, 0, 1) }
export function toggleAutoPalette(v) { autoPalette = v }

var MAX_ORBS = 9
var oPos = array(MAX_ORBS)
var oHue = array(MAX_ORBS)
var simT = 0 // master harmonic clock (wraps cleanly at full cycle 60.0s so all orbs re-sync!)

// Crisp crossing-spark trail buffer
var sparkV = array(pixelCount)
for (var p = 0; p < pixelCount; p++) sparkV[p] = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.008, 1)

  var spd = 0.35 + speed * 1.35
  // Full harmonic resynchronization period = 40.0 clock units
  simT = mod(simT + dt * spd, 40.0)

  var spDecay = pow(0.004, dt * 3.8)
  for (var p = 0; p < pixelCount; p++) sparkV[p] *= spDecay

  var n = clamp(floor(5 + orbCount * (MAX_ORBS - 5)), 5, MAX_ORBS)
  var baseH = autoPalette ? mod(palettePos + paletteDrift, 1) : palettePos

  // Compute exact harmonic pendulum positions:
  // Orb i completes (12 + i) full oscillations in every 40.0-unit master cycle!
  // -> Guaranteed to split into 2 waves, 3 waves, chaos, and snap back to unison!
  for (var i = 0; i < n; i++) {
    var cycles = 12 + i
    var theta = (simT / 40.0) * cycles * PI2
    // Span 0.05..0.95 smoothly with cosine (natural pendulum slow-down at top & bottom turnarounds!)
    oPos[i] = 0.50 - 0.44 * cos(theta)
    // Sleek alternating metallic gold (0.10) & sapphire (0.62) shifted by palette
    oHue[i] = mod(baseH + ((i % 2 == 0) ? 0.10 : 0.60) + (i / MAX_ORBS) * 0.06, 1)
  }

  // Subtle diamond spark whenever two orbs cross paths closely
  for (var a = 0; a < n; a++) {
    for (var b = a + 1; b < n; b++) {
      if (abs(oPos[a] - oPos[b]) < 0.012) {
        var cIdx = clamp(floor(oPos[a] * (pixelCount - 1)), 0, pixelCount - 1)
        sparkV[cIdx] = max(sparkV[cIdx], 0.85)
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var n = clamp(floor(5 + orbCount * (MAX_ORBS - 5)), 5, MAX_ORBS)

  var outV = 0
  var outH = 0.10
  var coreHit = 0

  for (var i = 0; i < n; i++) {
    var d = abs(pct - oPos[i])
    var r = 0.024
    if (d < r * 2.2) {
      var norm = d / r
      var ov = exp(-norm * norm * 2.4)
      if (ov > outV) outH = oHue[i]
      outV = min(1, outV + ov * 0.85)
      if (d < 0.010) coreHit = max(coreHit, 1.0 - d / 0.010)
    }
  }

  // Crisp platinum crossing sparks
  var sv = sparkV[index]
  if (sv > outV) {
    outV = sv
    coreHit = max(coreHit, sv)
  }

  if (outV < 0.008) {
    hsv(0, 0, 0)
    return
  }

  // Metallic liquid-gold / platinum specular core against pure obsidian glass
  var sat = clamp(0.88 - coreHit * 0.72, 0.08, 0.94)
  hsv(outH, sat, pow(clamp(outV, 0, 1), 1.55))
}
