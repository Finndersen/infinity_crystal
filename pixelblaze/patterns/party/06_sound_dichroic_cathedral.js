/*
  06 - Sound: Dichroic Cathedral (Stained-Glass Architectural Organ) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Regal, architectural stained-glass light organ — smooth & sculptural, never chaotic:
  - Deep obsidian glass arches separate slowly gliding dichroic stained-glass panes
  - Bass swells breathe luminous warm-gold/magenta light up the 6-rib lower pillars (0..75cm)
  - Mids & melodies smoothly brighten and shift the dichroic stained-glass bands
  - Treble & chord shimmer illuminate the top 31cm diamond crown (75..106cm) like a
    glowing cathedral rose window tapering to a jewel-white apex!
*/

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)
var NOISE_FLOOR = 0.00025

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.55
var decay = 0.65       // slow, regal stained-glass release
var hueShift = 0.0
var autoPalette = 1
var paletteDrift = random(1)

export function sliderSensitivity(v) { sensitivity = v }
export function sliderDecay(v) { decay = v }
export function sliderHueShift(v) { hueShift = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Scale-free rolling per-band baselines (smooth musical envelopes, no chaotic strobing)
var bassAvg = 0.003
var midAvg = 0.003
var trebAvg = 0.002

// Smooth architectural light envelopes (0..1)
var pillarEnv = 0      // bass-driven lower cathedral pillar swell
var glassEnv = 0       // mid-driven stained-glass window illumination
var crownEnv = 0       // treble-driven top 31cm rose-window halo
var collarPulse = 0    // gentle golden arch ring at 75cm on strong bass swells

// Slow, stately architectural drift phases
var driftPhase = 0
var breathPhase = 0
var colorTilt = 0      // smoothly shifts between the two dichroic glass colors with melody

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.009, 1)

  // Slow, majestic upward cathedral drift
  driftPhase = mod(driftPhase + dt * (0.045 + glassEnv * 0.055), 1)
  breathPhase = mod(breathPhase + dt * 0.12, 1)

  var bassSum = 0
  var midSum = 0
  var trebSum = 0
  var engRaw = 0

  if (light != -1) {
    engRaw = energyAverage
    for (var b = 0; b < 5; b++) bassSum += max(0, frequencyData[b] - NOISE_FLOOR)
    for (var m = 5; m < 16; m++) midSum += max(0, frequencyData[m] - NOISE_FLOOR)
    for (var t = 16; t < 32; t++) trebSum += max(0, frequencyData[t] - NOISE_FLOOR)
  } else {
    engRaw = 0.03
    bassSum = (0.35 + 0.65 * pow(wave(time(0.04)), 3)) * 0.04
    midSum = (0.3 + 0.7 * wave(time(0.06) + 0.3)) * 0.035
    trebSum = (0.25 + 0.75 * pow(wave(time(0.05) + 0.6), 2)) * 0.025
  }

  var hasAudio = (engRaw > 0.0005 || (bassSum + midSum + trebSum) > 0.0008) ? 1 : 0
  var minFloor = mix(0.0025, 0.0004, sensitivity)
  var gainBoost = mix(0.65, 1.55, sensitivity)

  // Scale-free continuous musical intensity per zone (smooth ratios, not jumpy binary triggers)
  var bassTarget = hasAudio ? clamp((bassSum / max(bassAvg, minFloor) - 0.55) * 0.85 * gainBoost, 0, 1) : 0
  var midTarget = hasAudio ? clamp((midSum / max(midAvg, minFloor) - 0.55) * 0.85 * gainBoost, 0, 1) : 0
  var trebTarget = hasAudio ? clamp((trebSum / max(trebAvg, minFloor * 0.7) - 0.55) * 0.9 * gainBoost, 0, 1) : 0

  // Smooth asymmetric attack / regal release so light swells organically like a pipe organ
  var atk = clamp(dt * 8.5, 0.05, 0.55)
  var rel = clamp(dt * mix(3.2, 0.75, decay), 0.01, 0.25)

  pillarEnv = (bassTarget > pillarEnv) ? mix(pillarEnv, bassTarget, atk) : mix(pillarEnv, bassTarget, rel)
  glassEnv = (midTarget > glassEnv) ? mix(glassEnv, midTarget, atk * 0.85) : mix(glassEnv, midTarget, rel)
  crownEnv = (trebTarget > crownEnv) ? mix(crownEnv, trebTarget, atk * 0.9) : mix(crownEnv, trebTarget, rel * 1.15)

  // Gentle collar arch glow at 75cm when bass swells deeply
  if (bassTarget > 0.72) {
    collarPulse = min(1.0, max(collarPulse, bassTarget))
  } else {
    collarPulse = max(0, collarPulse - dt * mix(2.2, 0.65, decay))
  }

  // Smoothly tilt dichroic color balance toward treble/mid brightness
  var targetTilt = clamp((trebTarget - bassTarget) * 0.5 + 0.5, 0, 1)
  colorTilt = mix(colorTilt, targetTilt, clamp(dt * 1.8, 0.01, 0.15))

  // Slow rolling per-band baselines so music stays expressive at any volume
  var avgRate = clamp(dt * 1.4, 0.01, 0.12)
  bassAvg = mix(bassAvg, max(bassSum, minFloor * 0.5), avgRate)
  midAvg = mix(midAvg, max(midSum, minFloor * 0.5), avgRate)
  trebAvg = mix(trebAvg, max(trebSum, minFloor * 0.35), avgRate)
}

export function render(index) {
  var pct = index / pixelCount
  var shift = autoPalette ? mod(hueShift + paletteDrift, 1) : hueShift

  // Two harmonious dichroic stained-glass colors (e.g. royal sapphire/violet & molten magenta/gold)
  var hueA = mod(0.64 + shift, 1) // deep cathedral sapphire-violet
  var hueB = mod(0.92 + shift, 1) // stained-glass ruby-gold
  var hueCrown = mod(0.50 + shift, 1) // luminous cyan-opal rose window

  var outV = 0
  var outH = hueA
  var outS = 0.94

  if (pct < CROWN) {
    // --- LOWER CATHEDRAL PILLARS (0..75cm): 3 stately stained-glass arches ---
    var bodyU = pct / CROWN // 0..1 across lower body

    // Crisp architectural stained-glass panes separated by deep obsidian shadow ribs
    var archWave = wave(bodyU * 3.0 - driftPhase)
    var paneMask = pow(archWave, 2.8) // sharp dark stone mullions between glowing glass panes

    // Bass organ swell rises smoothly from the pedestal (0.0) up the pillars
    var bassRise = clamp(1.0 - bodyU * 0.85, 0.15, 1.0) * pillarEnv
    var midGlass = paneMask * (0.18 + glassEnv * 0.82)

    outV = clamp(max(midGlass, bassRise * (0.28 + 0.72 * paneMask)), 0, 1)

    // Dichroic hue smoothly transitions across each stained-glass arch
    var paneBlend = wave(bodyU * 1.5 + breathPhase * 0.5) * 0.65 + colorTilt * 0.35
    outH = mod(mix(hueB, hueA, clamp(paneBlend, 0, 1)), 1)
    // Specular jewel sheen only at the brightest stained-glass crest
    outS = clamp(0.96 - pow(outV, 3.0) * 0.38, 0.45, 1)
  } else {
    // --- TOP 31cm DIAMOND CROWN (75..106cm): Cathedral Rose Window & Apex Spire ---
    var crownU = (pct - CROWN) / (1 - CROWN) // 0 at 75cm collar -> 1 at apex

    // Symmetrical vaulted halo centered in the crown + gentle apex jewel
    var vaultArch = pow(sin(crownU * PI), 1.6)
    var apexJewel = pow(crownU, 4.0) * (0.35 + crownEnv * 0.65)
    var crownShimmer = 0.65 + 0.35 * wave(crownU * 2.0 + driftPhase * 1.5)

    outV = clamp((vaultArch * crownEnv * crownShimmer) + apexJewel * max(crownEnv, pillarEnv * 0.6), 0, 1)
    outH = mod(mix(hueA, hueCrown, clamp(crownU * 0.7 + colorTilt * 0.3, 0, 1)), 1)
    outS = clamp(0.92 - pow(outV, 2.4) * 0.62 - apexJewel * 0.35, 0.12, 1)
  }

  // Glowing golden-white gothic arch ring right at the 75cm crown collar on deep bass swells
  if (collarPulse > 0.04) {
    var dC = abs(pct - CROWN)
    if (dC < 0.045) {
      var cv = pow(1 - dC / 0.045, 2.2) * collarPulse * 0.9
      if (cv > outV) {
        outV = cv
        outH = mod(hueB + 0.08, 1)
        outS = clamp(0.65 - cv * 0.45, 0.12, 1)
      }
    }
  }

  if (outV < 0.012) {
    hsv(0, 0, 0)
    return
  }

  hsv(outH, outS, pow(clamp(outV, 0, 1), 1.65))
}
