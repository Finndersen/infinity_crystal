/*
  03 - Molten Opal (Sunset Wash) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Lush ambient room-lighting mode inspired by golden amber -> ember coral -> hot
  magenta crystal glow. Slow rising Perlin heat-waves ripple up all 6 lower seams
  and intensify into a glowing opal jewel in the 3-rib diamond crown.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 1.25
var contrast = 0.65  // 0 = lush moving wash, 1 = deep sculptural molten ribbons
var palette = 0.0    // 0 = Molten Sunset, 0.5 = Tropical Aurora, 1 = Amethyst Rose
var autoPalette = 1
var paletteDrift = random(1) // fresh random starting palette on every launch

export function sliderSpeed(v) { speed = 0.35 + v * 3.25 }
export function sliderContrast(v) { contrast = 0.25 + v * 0.75 }
export function sliderPalette(v) { palette = v }
export function toggleAutoPalette(v) { autoPalette = v }

var flowT = 0
var driftT = 0
var waveT = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  // Keep Perlin coordinates bounded well below 256 wrap
  flowT = mod(flowT + dt * (0.75 * speed), 256)
  driftT = mod(driftT + dt * (0.28 * speed), 256)
  waveT = mod(waveT + dt * (0.16 * speed), 1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.012, 1)
}

function getOpalHue(pct, swirl) {
  // Base-to-apex curated gradient (no harsh muddy greens unless Aurora is selected)
  var pal = autoPalette ? wave(paletteDrift + palette * 0.5) : palette
  var p = clamp(pct + swirl * 0.18, 0, 1)
  if (pal < 0.5) {
    var k = pal * 2
    // Sunset Opal: Golden Amber (0.11) -> Coral Red (0.01) -> Hot Magenta (0.88)
    var sunsetH = (p < 0.55)
      ? mix(0.115, 0.015, p / 0.55)
      : mix(1.015, 0.875, (p - 0.55) / 0.45)
    // Tropical Aurora: Deep Teal (0.50) -> Aqua (0.42) -> Electric Violet (0.76)
    var auroraH = (p < 0.55)
      ? mix(0.49, 0.40, p / 0.55)
      : mix(0.40, 0.77, (p - 0.55) / 0.45)
    return mod(mix(sunsetH, auroraH, k), 1)
  } else {
    var k2 = (pal - 0.5) * 2
    var auroraH2 = (p < 0.55)
      ? mix(0.49, 0.40, p / 0.55)
      : mix(0.40, 0.77, (p - 0.55) / 0.45)
    // Amethyst Rose: Deep Indigo (0.70) -> Orchid (0.84) -> Warm Peach-Gold (0.07 -> 1.07)
    var roseH = mix(0.70, 1.06, p)
    return mod(mix(auroraH2, roseH, k2), 1)
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Layered rising Perlin plumes + clear upward lava swells
  var n1 = perlin(pct * 3.8 - flowT, driftT, 1.3, 42)
  var n2 = perlin(pct * 8.5 - flowT * 1.65, driftT * 1.4, 4.7, 99)
  var swell = wave(pct * 2.2 - waveT + n1 * 0.35)
  var heat = clamp(0.25 + swell * 0.5 + n1 * 0.55 + n2 * 0.25, 0, 1)

  // Slight crown focus as molten plumes converge into the 3 upper diamond ribs
  var apexFocus = (pct > CROWN) ? mix(1.0, 1.18, (pct - CROWN) / (1 - CROWN)) : 1.0

  // Contrast controls how deep the dark valleys get between glowing molten waves
  var floorV = mix(0.18, 0.01, contrast)
  var shaped = pow(heat, mix(1.5, 3.8, contrast))
  var v = clamp((floorV + (1 - floorV) * shaped) * apexFocus, 0, 1)

  var h = getOpalHue(pct, n1 * 1.3 + (swell - 0.5) * 0.5)

  // Incandescent white-gold glint on the hottest rising crests
  var hotCrest = clamp((heat - 0.72) / 0.28, 0, 1)
  var s = clamp(0.98 - hotCrest * hotCrest * 0.52, 0.4, 1)

  hsv(h, s, pow(v, 1.6))
}
