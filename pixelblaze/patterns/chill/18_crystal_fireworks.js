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
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var launchRate = 0.55
var gravity = 0.45
var sparkle = 0.78
var burstSize = 0.62

export function sliderLaunchRate(v) { launchRate = v }
export function sliderBurstSize(v) { burstSize = v }
export function sliderGravity(v) { gravity = 0.1 + v * 0.9 }
export function sliderSparkle(v) { sparkle = v }

// Up to 2 rockets ascending at a time
var MAX_ROCKETS = 2
var rActive = array(MAX_ROCKETS)
var rPos = array(MAX_ROCKETS)
var rVel = array(MAX_ROCKETS)
var rBurstH = array(MAX_ROCKETS) // target burst height inside the diamond crown
var rHue = array(MAX_ROCKETS)

// Shared explosion spark pool (rich glittering burst embers)
var MAX_SPARKS = 40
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
var pixIsSpark = array(pixelCount) // 0 = rocket trail (clean fade), 1 = explosion ember (sparkles!)

var launchTimer = 0.2
var paletteIdx = floor(random(6))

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
      // Wide burst altitude variation (mid-crystal 0.44 .. top crown 0.95) for layered depth
      rBurstH[r] = 0.44 + random(0.51)
      // Launch velocity tuned so the rocket decelerates smoothly and nearly stalls at rBurstH
      var g = 0.65 + gravity * 1.15
      rVel[r] = sqrt(2 * g * rBurstH[r])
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
  var count = 16
  var spreadScale = 0.48 + burstSize * 0.85
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 0 && spawned < count) {
      sActive[s] = 1
      sPos[s] = pos
      // Symmetric burst around detonation point; configurable spread via sliderBurstSize
      var dir = (spawned % 2 == 0) ? 1 : -1
      sVel[s] = dir * (0.12 + random(0.48)) * spreadScale
      sMaxLife[s] = 1.15 + random(1.05)
      sLife[s] = sMaxLife[s]
      // Rich dual-tone color shimmer inside each firework shell
      sHue[s] = mod(baseHue + (random(1) - 0.5) * 0.14, 1)
      sPhase[s] = random(1)
      spawned++
    }
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  // Snappy ~155ms punchy burst flash
  flashV = max(0, flashV - dt * 6.4)

  // Clean rocket fade + colorful twinkle glints ONLY inside exploded firework embers (not the rocket trail!)
  var trailDecay = pow(0.025, dt * 2.6)
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= trailDecay
    if (pixV[p] < 0.015) {
      pixIsSpark[p] = 0
    } else if (pixIsSpark[p] == 1 && sparkle > 0.05 && pixV[p] > 0.04 && pixV[p] < 0.45 && random(1) < 0.10 * sparkle) {
      pixV[p] = 0.76 + random(0.18)
      pixS[p] = 0.55 + random(0.38) // keep glints richly colored rather than washed white
      pixIsSpark[p] = 0 // glint once crisply, then fade cleanly into dark glass
    }
  }

  // Schedule rocket launches
  launchTimer -= dt
  if (launchTimer <= 0) {
    launchRocket()
    var gap = mix(3.4, 0.85, launchRate)
    launchTimer = gap * (0.7 + random(0.6))
  }

  var g = 0.65 + gravity * 1.15

  // 1. Advance ascending rockets (warm gold comet head decelerating to a near-stall at apex)
  for (var r = 0; r < MAX_ROCKETS; r++) {
    if (rActive[r] == 1) {
      var prevP = rPos[r]
      rPos[r] += rVel[r] * dt
      rVel[r] -= g * dt

      // Paint continuous golden comet streak along path
      var i0 = clamp(floor(min(prevP, rPos[r]) * (pixelCount - 1)), 0, pixelCount - 1)
      var i1 = clamp(ceil(max(prevP, rPos[r]) * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = i0; k <= i1; k++) {
        pixV[k] = 0.56
        pixH[k] = 0.095 // warm firework rocket gold
        pixS[k] = 0.62
        pixIsSpark[k] = 0
      }

      // Detonate right as the rocket slows to a stall at its target altitude (or reaches ceiling)
      if (rVel[r] <= 0.10 || rPos[r] >= 0.96) {
        var burstP = clamp(rPos[r], 0.40, 0.95)
        rActive[r] = 0
        detonate(burstP, rHue[r])
      }
    }
  }

  // 2. Advance explosion sparks (realistic air-braked burst -> graceful twinkling cascade)
  var sparkG = (0.065 + gravity * 0.155)
  var drag = pow(0.14, dt)
  for (var s = 0; s < MAX_SPARKS; s++) {
    if (sActive[s] == 1) {
      sVel[s] = sVel[s] * drag - sparkG * dt
      sPos[s] += sVel[s] * dt
      sLife[s] -= dt
      sPhase[s] = mod(sPhase[s] + dt * (6.5 + sparkle * 10.5), 1)

      if (sLife[s] <= 0 || sPos[s] < 0) {
        sActive[s] = 0
      } else if (sPos[s] <= 1.0) {
        var lifeFrac = clamp(sLife[s] / sMaxLife[s], 0, 1)
        // Natural twinkling glitter as embers cool and drift downward
        var twWave = pow(wave(sPhase[s]), 2.6)
        var twinkle = 1.0 - sparkle * 0.78 * (1.0 - twWave)
        var v = pow(lifeFrac, 0.78) * twinkle * 0.68
        // Rich colorful embers (preserve vivid jewel color through the twinkling fade)
        var sat = clamp(1.0 - pow(lifeFrac, 3.2) * 0.45 - (twWave > 0.93 ? 0.15 : 0), 0.45, 1)

        var fIdx = sPos[s] * (pixelCount - 1)
        var idx = clamp(floor(fIdx), 0, pixelCount - 1)
        if (v > pixV[idx]) {
          pixV[idx] = v
          pixH[idx] = sHue[s]
          pixS[idx] = sat
          pixIsSpark[idx] = 1
        }
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Crisp white "bang" flash right at detonation (punchy initial pop -> fast fade before colored sparks bloom)
  var fv = 0
  if (flashV > 0.02) {
    var burstProg = 1.0 - flashV // 0 at detonation -> 1 as flash fades
    var curRad = mix(0.045, 0.095 + burstSize * 0.065, burstProg)
    var d = abs(pct - flashPos)
    if (d < curRad) {
      fv = pow(1 - d / curRad, 1.35) * pow(flashV, 0.75)
    }
  }

  var pv = pixV[index]
  if (fv >= pv && fv > 0.01) {
    // Blistering crisp white detonation pop (subtle hue tint only at outer fading rim)
    hsv(flashHue, clamp(0.18 - fv * 0.25, 0.0, 0.35), clamp(fv * 1.5, 0, 1))
  } else if (pv > 0.008) {
    hsv(pixH[index], pixS[index], pow(clamp(pv, 0, 1), 1.55))
  } else {
    hsv(0, 0, 0)
  }
}
