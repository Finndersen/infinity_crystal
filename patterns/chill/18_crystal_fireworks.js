/*
  18 - Crystal Fireworks [Chill / Showpiece]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Inspired by firework rocket sparks, custom-choreographed for your crystal:
  1. Warm gold rockets launch from the pedestal (0.0) up all 6 lower seams,
     leaving a glowing ember trail as they decelerate under gravity.
  2. Once inside the 3-rib diamond crown (> 60/106), the rocket detonates with
     a white-hot flash and explodes into a shower of colorful, glittering sparks
     that burst toward the apex and cascade back down through the mirrors!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring

var CROWN = 60 / 106 // ~0.566: diamond crown starts here

var launchRate = 0.55
var gravity = 0.45
var sparkle = 0.7

export function sliderLaunchRate(v) { launchRate = v }
export function sliderGravity(v) { gravity = 0.15 + v * 0.85 }
export function sliderSparkle(v) { sparkle = v }

// Up to 2 rockets ascending at a time
var MAX_ROCKETS = 2
var rActive = array(MAX_ROCKETS)
var rPos = array(MAX_ROCKETS)
var rVel = array(MAX_ROCKETS)
var rBurstH = array(MAX_ROCKETS) // target burst height inside the diamond crown
var rHue = array(MAX_ROCKETS)

// Shared explosion spark pool (glittering falling embers)
var MAX_SPARKS = 28
var sActive = array(MAX_SPARKS)
var sPos = array(MAX_SPARKS)
var sVel = array(MAX_SPARKS)
var sLife = array(MAX_SPARKS)
var sMaxLife = array(MAX_SPARKS)
var sHue = array(MAX_SPARKS)
var sPhase = array(MAX_SPARKS)

// Brief white-hot detonation flash
var flashPos = 0.8
var flashV = 0
var flashHue = 0.1

var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixS = array(pixelCount)

var launchTimer = 0.2
var paletteIdx = 0

for (var r = 0; r < MAX_ROCKETS; r++) rActive[r] = 0
for (var s = 0; s < MAX_SPARKS; s++) sActive[s] = 0

function nextFireworkHue() {
  // Curated vibrant firework hues: Hot Magenta, Electric Cyan, Gold, Emerald, Violet, Ruby
  paletteIdx = (paletteIdx + 1) % 6
  if (paletteIdx == 0) return 0.89 // hot magenta
  if (paletteIdx == 1) return 0.52 // electric cyan
  if (paletteIdx == 2) return 0.11 // molten gold
  if (paletteIdx == 3) return 0.38 // emerald aqua
  if (paletteIdx == 4) return 0.76 // ultraviolet
  return 0.98                      // ruby rose
}

function launchRocket() {
  for (var r = 0; r < MAX_ROCKETS; r++) {
    if (rActive[r] == 0) {
      rActive[r] = 1
      rPos[r] = 0.0
      // Aim detonation squarely inside the top diamond crown (0.68 .. 0.94)
      rBurstH[r] = CROWN + 0.12 + random(0.26)
      // Calculate launch velocity so the rocket gracefully crests right near rBurstH
      var g = 0.55 + gravity * 1.15
      rVel[r] = sqrt(2 * g * rBurstH[r]) * 1.06
      rHue[r] = nextFireworkHue()
      return
    }
  }
}

function detonate(pos, baseHue) {
  flashPos = pos
  flashV = 1.0
  flashHue = baseHue

  var spawned = 0
  var count = 14
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 0 && spawned < count) {
      sActive[s] = 1
      sPos[s] = pos
      // Symmetric burst: some sparks shoot up into the apex tip, most fan downward
      var dir = (spawned % 3 == 0) ? 1 : -1
      sVel[s] = dir * (0.12 + random(0.55))
      sMaxLife[s] = 0.9 + random(1.1)
      sLife[s] = sMaxLife[s]
      // Slight dual-tone shimmer inside each firework burst
      sHue[s] = mod(baseHue + (random(1) - 0.5) * 0.10, 1)
      sPhase[s] = random(1)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  flashV = max(0, flashV - dt * 5.5)

  // Decay pixel trail buffer smoothly (leaving dark obsidian glass between fireworks)
  var trailDecay = pow(0.025, dt * 2.8)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= trailDecay
  }

  // Schedule rocket launches
  launchTimer -= dt
  if (launchTimer <= 0) {
    launchRocket()
    var gap = mix(3.4, 0.75, launchRate)
    launchTimer = gap * (0.7 + random(0.6))
  }

  var g = 0.55 + gravity * 1.15

  // 1. Advance ascending rockets (warm gold comet head + sparkling ember trail)
  for (var r = 0; r < MAX_ROCKETS; r++) {
    if (rActive[r] == 1) {
      var prevP = rPos[r]
      rPos[r] += rVel[r] * dt
      rVel[r] -= g * dt

      // Paint continuous golden comet streak along path
      var i0 = clamp(floor(min(prevP, rPos[r]) * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(max(prevP, rPos[r]) * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = i0; k <= i1; k++) {
        pixV[k] = 0.95
        pixH[k] = 0.095 // warm firework rocket gold
        pixS[k] = 0.55
      }

      // Detonate once it reaches target height in the diamond crown or starts cresting
      if (rPos[r] >= rBurstH[r] || rVel[r] <= 0.08) {
        var burstP = clamp(rPos[r], CROWN + 0.06, 0.96)
        rActive[r] = 0
        detonate(burstP, rHue[r])
      }
    }
  }

  // 2. Advance explosion sparks (air drag + gentle gravity + crackling glitter!)
  var sparkG = (0.18 + gravity * 0.45)
  var drag = pow(0.28, dt)
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 1) {
      sVel[s] = sVel[s] * drag - sparkG * dt
      sPos[s] += sVel[s] * dt
      sLife[s] -= dt
      sPhase[s] = mod(sPhase[s] + dt * (5.5 + sparkle * 9.0), 1)

      if (sLife[s] <= 0 || sPos[s] < 0) {
        sActive[s] = 0
      } else if (sPos[s] <= 1.0) {
        var lifeFrac = clamp(sLife[s] / sMaxLife[s], 0, 1)
        // Glittering crackle twinkle as sparks drift downward!
        var twinkle = 1.0 - sparkle * 0.72 * (1.0 - pow(wave(sPhase[s]), 2.5))
        var v = pow(lifeFrac, 0.85) * twinkle

        var fIdx = sPos[s] * (pixelCount - 1)
        var idx = clamp(floor(fIdx), 0, pixelCount - 1)
        if (v > pixV[idx]) {
          pixV[idx] = v
          pixH[idx] = sHue[s]
          // Sparks start blazing white-hot and cool into rich saturated jewel tones
          pixS[idx] = clamp(1.0 - pow(lifeFrac, 2.5) * 0.85 - (twinkle > 0.92 ? 0.25 : 0), 0.05, 1)
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Brief white-hot detonation bloom right inside the diamond crown
  var fv = 0
  if (flashV > 0.02) {
    var d = abs(pct - flashPos)
    if (d < 0.09) {
      fv = pow(1 - d / 0.09, 1.8) * flashV
    }
  }

  var pv = pixV[index]
  if (fv >= pv && fv > 0.01) {
    hsv(flashHue, clamp(0.4 - fv * 0.4, 0, 1), pow(clamp(fv, 0, 1), 1.3))
  } else if (pv > 0.008) {
    hsv(pixH[index], pixS[index], pow(clamp(pv, 0, 1), 1.55))
  } else {
    hsv(0, 0, 0)
  }
}
