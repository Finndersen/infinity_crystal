/*
  26 - Crystal - Prism Ascension (Rising White Orb -> Rainbow Crown Explosion) [Chill / Showpiece]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Cinematic 4-act light show choreographed to your crystal's exact geometry:
  1. Awakening: A tiny, dim pure-white light seed forms at the pedestal base (0.0)
  2. Ascension: As it climbs up the 6 lower ribs (0..75cm), it grows brighter, wider,
     and more energetic with a shimmering plasma trail
  3. Critical Orb: Inside the top 31cm diamond crown (75..106cm), it swells into a
     large, blazing white-hot glowing orb trembling with stored energy
  4. Prismatic Explosion: The white orb shatters into a dazzling explosion of vivid
     rainbow colors, chromatic shockwaves, and glittering prism shards cascading down!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var speed = 0.5
var orbSize = 0.6
var burstEnergy = 0.7

export function sliderSpeed(v) { speed = v }
export function sliderOrbSize(v) { orbSize = v }
export function sliderBurstEnergy(v) { burstEnergy = v }

// Phase state machine:
// 0 = Continuous ascension (dim seed at base -> swelling trembling white orb moving into crown)
// 1 = Rainbow explosion & graceful fade
var phase = 0
var phaseT = 0
var orbPos = 0.0
var orbRad = 0.02
var orbBright = 0.1
var orbCharge = 0 // 0..1 pressure buildup near the top before bursting
var tremorPhase = 0
var burstOrigin = 0.90
var burstHueOffset = random(1)

// Expanding rainbow shockwaves from the crown explosion
var waveDist = 0
var waveLife = 0
var whiteFlash = 0

// 24 vivid rainbow prism shards bursting outward from the crown orb
var MAX_SHARDS = 24
var sActive = array(MAX_SHARDS)
var sPos = array(MAX_SHARDS)
var sVel = array(MAX_SHARDS)
var sLife = array(MAX_SHARDS)
var sMaxLife = array(MAX_SHARDS)
var sHue = array(MAX_SHARDS)
var sPhase = array(MAX_SHARDS)
for (var s = 0; s < MAX_SHARDS; s++) sActive[s] = 0

// Per-pixel glowing trail & rainbow sparkle buffer
var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixS = array(pixelCount)
var pixIsShard = array(pixelCount)
for (var p = 0; p < pixelCount; p++) {
  pixV[p] = 0
  pixH[p] = 0
  pixS[p] = 0
  pixIsShard[p] = 0
}

function triggerRainbowExplosion() {
  phase = 1
  phaseT = 0
  orbCharge = 0
  whiteFlash = 1.0
  waveDist = 0.0
  waveLife = 1.0
  burstHueOffset = random(1)

  var spread = 0.55 + burstEnergy * 0.9
  for (var s = 0; s < MAX_SHARDS; s++) {
    sActive[s] = 1
    sPos[s] = burstOrigin + (random(1) - 0.5) * 0.05
    // Fan mostly downward & outward through the crown and upper crystal, some upward to apex
    var dir = (s % 3 == 0) ? 1 : -1
    sVel[s] = dir * (0.14 + random(0.65)) * spread
    sMaxLife[s] = 2.4 + random(2.6)
    sLife[s] = sMaxLife[s]
    // Full vivid rainbow spectrum distributed cleanly across the burst shards!
    sHue[s] = mod(burstHueOffset + (s / MAX_SHARDS) + (random(1) - 0.5) * 0.04, 1)
    sPhase[s] = random(1)
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  var spd = 0.45 + speed * 1.25
  phaseT += dt * spd
  tremorPhase = mod(tremorPhase + dt * 16.0, 1)

  // Decay trail buffer + crisp prism sparkle glints on exploded rainbow shards
  var decay = pow(0.05, dt * (phase == 1 ? 1.15 : 3.2))
  var maxPixV = 0
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
    if (pixV[p] < 0.012) {
      pixIsShard[p] = 0
    } else if (pixIsShard[p] == 1 && pixV[p] > 0.035 && pixV[p] < 0.40 && random(1) < 0.055) {
      pixV[p] = 0.55 + random(0.30)
      pixS[p] = 0.25 + random(0.45)
      pixIsShard[p] = 0
    }
    if (pixV[p] > maxPixV) maxPixV = pixV[p]
  }

  whiteFlash = max(0, whiteFlash - dt * 4.5)

  if (phase == 0) {
    // --- CONTINUOUS ASCENSION: dim white seed climbs, swells & builds pressure seamlessly until bursting ---
    var riseDur = 3.6
    var u = clamp(phaseT / riseDur, 0, 1)
    // Smooth continuous motion all the way to burstOrigin (never stops stationary!)
    // Gentle ease-in at the base, gliding continuously into the top 31cm crown
    var posU = pow(u, 1.15)
    orbPos = mix(0.02, burstOrigin, posU)
    // Pressure ramps up dramatically in the upper 35% of the climb as it enters the diamond crown
    orbCharge = clamp((u - 0.60) / 0.40, 0, 1)
    orbBright = mix(0.10, 1.0, pow(u, 1.1))
    // Swells smoothly while moving from tiny seed -> big glowing white orb at peak
    var baseRad = mix(0.016, 0.055 + orbSize * 0.035, pow(u, 1.3))
    var swellRad = (0.045 + orbSize * 0.055) * pow(orbCharge, 1.2)
    orbRad = baseRad + swellRad

    // Paint subtle white energy wake trailing behind the rising orb
    if (u > 0.22) {
      var idx = clamp(floor(orbPos * (pixelCount - 1)), 0, pixelCount - 1)
      var wakeV = orbBright * 0.42
      if (wakeV > pixV[idx]) {
        pixV[idx] = wakeV
        pixH[idx] = 0.60
        pixS[idx] = 0.08
        pixIsShard[idx] = 0
      }
    }

    if (u >= 1.0) {
      triggerRainbowExplosion()
    }
  } else {
    // --- RAINBOW EXPLOSION & GRACEFUL FADE ---
    orbBright = 0
    if (waveLife > 0) {
      waveDist += (0.55 + burstEnergy * 0.55) * dt
      waveLife = max(0, waveLife - dt * 1.15)
    }

    var drag = pow(0.14, dt)
    var grav = 0.055 + burstEnergy * 0.055
    var anyAlive = 0
    for (var s = 0; s < MAX_SHARDS; s++) {
      if (sActive[s] == 1) {
        anyAlive = 1
        sVel[s] = sVel[s] * drag - grav * dt
        sPos[s] += sVel[s] * dt
        sLife[s] -= dt
        sPhase[s] = mod(sPhase[s] + dt * 8.0, 1)

        if (sLife[s] <= 0 || sPos[s] < 0) {
          sActive[s] = 0
        } else if (sPos[s] <= 1.0) {
          var lf = clamp(sLife[s] / sMaxLife[s], 0, 1)
          var tw = 0.35 + 0.65 * pow(wave(sPhase[s]), 2.2)
          // Smooth, natural quadratic tail-off instead of an abrupt drop at end of life
          var sv = pow(lf, 1.85) * tw
          var sIdx = clamp(floor(sPos[s] * (pixelCount - 1)), 0, pixelCount - 1)
          if (sv > pixV[sIdx]) {
            pixV[sIdx] = sv
            pixH[sIdx] = sHue[s]
            // Deep, vivid rainbow saturation (brief white glint only on sharpest twinkle peak)
            pixS[sIdx] = (tw > 0.94 && lf > 0.4) ? 0.18 : 0.96
            pixIsShard[sIdx] = 1
          }
        }
      }
    }

    // Start the next white seed immediately with zero dead gap once the last shimmer has faded out
    if (anyAlive == 0 && maxPixV < 0.018 && waveLife <= 0) {
      phase = 0
      phaseT = 0
      orbPos = 0.02
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var outV = pixV[index]
  var outH = pixH[index]
  var outS = pixS[index]

  // 1. Rising & Continuously Swelling Pure-White Glowing Orb
  if (orbBright > 0.01) {
    var dOrb = abs(pct - orbPos)
    if (dOrb < orbRad) {
      var core = pow(1.0 - dOrb / orbRad, 1.55)
      // High-energy shimmer ripple builds as the orb climbs & nears burst pressure
      var energyPulse = (orbCharge > 0.05) ? (0.85 + 0.15 * wave(tremorPhase + pct * 8)) : (0.92 + 0.08 * wave(tremorPhase * 0.5))
      var ov = core * orbBright * energyPulse
      if (ov > outV) {
        outV = ov
        // Pure crisp white core with prismatic rainbow fringe emerging as pressure peaks!
        if (orbCharge > 0.1 && core < 0.45) {
          outH = mod(burstHueOffset + pct * 3.0 + tremorPhase, 1)
          outS = clamp(orbCharge * 0.88, 0, 0.88)
        } else {
          outH = 0.60
          outS = clamp(0.12 - ov * 0.12, 0.0, 0.14)
        }
      }
    }
  }

  // 2. Expanding Rainbow Shockwave Ring + Prismatic Crown Bloom (Act 3)
  if (waveLife > 0.02) {
    var dB = abs(pct - burstOrigin)
    var edge = abs(dB - waveDist)
    if (edge < 0.075) {
      var wv = pow(1.0 - edge / 0.075, 1.7) * waveLife
      if (wv > outV) {
        outV = wv
        // Full vivid rainbow spectrum sweeping outward across the wave front!
        outH = mod(burstHueOffset + pct * 2.2 - waveDist * 1.4, 1)
        outS = clamp(0.98 - pow(wv, 3.0) * 0.35, 0.55, 1)
      }
    }
  }

  // 3. Brief White-Hot Detonation Flash right at the moment the white orb shatters into rainbow
  if (whiteFlash > 0.02) {
    var prog = 1.0 - whiteFlash
    var fRad = mix(0.04, 0.14 + orbSize * 0.08, prog)
    var dF = abs(pct - burstOrigin)
    if (dF < fRad) {
      var fv = pow(1.0 - dF / fRad, 1.5) * whiteFlash
      if (fv > outV) {
        outV = clamp(fv * 1.2, 0, 1)
        outH = mod(burstHueOffset + pct * 3.0, 1)
        outS = clamp(prog * 0.85, 0.0, 0.85) // flashes pure white -> blooms into rainbow!
      }
    }
  }

  if (outV < 0.008) {
    hsv(0, 0, 0)
    return
  }

  var isPeak = (orbCharge > 0.5 && orbBright > 0.8) || (whiteFlash > 0.25)
  hsv(outH, outS, isPeak ? clamp(outV, 0, 1) : pow(clamp(outV, 0, 1), 1.5))
}
