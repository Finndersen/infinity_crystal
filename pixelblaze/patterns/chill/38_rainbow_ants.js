/*
  38 - Crystal - Rainbow Ants (Twitching Prism Colony) [Chill / Showcase]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Inspired by the scurrying rainbow-ant trail effect, expanded into a living neon colony:
  - 18 tiny neon-rainbow ants scurry up and down the mirrored seams with lively
    stop-and-go insect twitching, sudden darts, and reversals
  - Periodic coordinated marching columns stream in crisp formation toward the 75cm crown
  - Passing ants trigger crisp iridescent "pheromone spark" flares where they cross!
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)

var speed = 0.55       // scurrying speed
var colonySize = 0.65  // number of active ants + marching trail density
var twitchAmt = 0.65   // insect-like darting, pausing & reversing

export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderColonySize(v) { colonySize = clamp(v, 0, 1) }
export function sliderTwitch(v) { twitchAmt = clamp(v, 0, 1) }

var MAX_ANTS = 18
var aPos = array(MAX_ANTS)
var aVel = array(MAX_ANTS)
var aHue = array(MAX_ANTS)
var aTimer = array(MAX_ANTS)
var aPause = array(MAX_ANTS) // 1 = brief insect antenna-twitch pause
for (var i = 0; i < MAX_ANTS; i++) {
  aPos[i] = random(1)
  aVel[i] = (random(1) < 0.5 ? 1 : -1) * (0.14 + random(0.28))
  aHue[i] = i / MAX_ANTS
  aTimer[i] = 0.15 + random(0.75)
  aPause[i] = 0
}

// Per-pixel trail + collision spark buffer
var pixV = array(pixelCount)
var pixH = array(pixelCount)
var pixS = array(pixelCount)
for (var p = 0; p < pixelCount; p++) { pixV[p] = 0; pixH[p] = 0; pixS[p] = 1 }

// Periodic synchronized marching ant column (classic rainbow-ant trail!)
var marchPhase = 0
var marchDir = 1
var marchEnv = 0
var marchTimer = 4.5
var hueDrift = random(1)

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  var spd = 0.35 + speed * 1.45
  hueDrift = mod(hueDrift + dt * 0.08 * spd, 1)

  // Crisp short insect trails so every tiny ant segment stays razor-distinct in the mirrors
  var decay = pow(0.002, dt * (3.5 + speed * 3.5))
  for (var p = 0; p < pixelCount; p++) {
    pixV[p] *= decay
  }

  // Periodic marching column swell
  marchTimer -= dt
  if (marchTimer <= 0) {
    marchEnv = 1.0
    marchDir = (random(1) < 0.65) ? 1 : -1
    marchTimer = 4.5 + random(4.5)
  }
  marchEnv = max(0, marchEnv - dt * 0.42)
  marchPhase = mod(marchPhase + marchDir * dt * (1.8 + speed * 3.2) + 100, 100)

  // Advance scurrying, twitching ants
  var activeCount = clamp(floor(6 + colonySize * (MAX_ANTS - 6)), 6, MAX_ANTS)
  for (var i = 0; i < activeCount; i++) {
    aTimer[i] -= dt
    if (aTimer[i] <= 0) {
      if (aPause[i] == 0 && random(1) < 0.32 * twitchAmt) {
        // Brief twitchy insect pause
        aPause[i] = 1
        aTimer[i] = 0.06 + random(0.14)
      } else {
        aPause[i] = 0
        // Sudden dart, sprint, or direction reversal
        var curDir = (aVel[i] < 0) ? -1 : 1
        var dir = (random(1) < 0.42 * twitchAmt) ? -curDir : curDir
        aVel[i] = dir * (0.12 + random(0.45))
        aTimer[i] = mix(0.85, 0.14, twitchAmt) * (0.5 + random(1.0))
      }
    }

    var prevP = aPos[i]
    if (aPause[i] == 1) {
      // Micro-twitch jitter in place
      aPos[i] = clamp(aPos[i] + (random(1) - 0.5) * 0.012, 0.01, 0.99)
    } else {
      aPos[i] += aVel[i] * spd * dt
      if (aPos[i] >= 0.99) { aPos[i] = 0.99; aVel[i] = -abs(aVel[i]) }
      if (aPos[i] <= 0.01) { aPos[i] = 0.01; aVel[i] = abs(aVel[i]) }
    }

    aHue[i] = mod(aHue[i] + dt * 0.12, 1)

    // Paint 2-LED ant segment + check for crossing-ant pheromone spark!
    var idx = clamp(floor(aPos[i] * (pixelCount - 1)), 0, pixelCount - 1)
    var prevIdx = clamp(floor(prevP * (pixelCount - 1)), 0, pixelCount - 1)
    var crossing = (pixV[idx] > 0.55 && abs(pixH[idx] - aHue[i]) > 0.12)

    pixV[idx] = 1.0
    pixH[idx] = aHue[i]
    pixS[idx] = crossing ? 0.08 : 0.98
    if (prevIdx != idx) {
      pixV[prevIdx] = max(pixV[prevIdx], 0.65)
      pixH[prevIdx] = aHue[i]
      pixS[prevIdx] = 0.96
    }
    if (crossing && idx > 0 && idx < pixelCount - 1) {
      // Crisp iridescent pheromone flare on crossing!
      pixV[idx - 1] = max(pixV[idx - 1], 0.85)
      pixV[idx + 1] = max(pixV[idx + 1], 0.85)
      pixS[idx - 1] = 0.25
      pixS[idx + 1] = 0.25
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var outV = pixV[index]
  var outH = pixH[index]
  var outS = pixS[index]

  // Overlay periodic synchronized marching rainbow-ant column!
  if (marchEnv > 0.04) {
    var slot = mod(index - marchPhase * 5.0 + 1000, 7)
    if (slot < 1.6) {
      var mv = (1.0 - abs(slot - 0.8) / 0.8) * marchEnv * 0.85
      if (mv > outV) {
        outV = mv
        outH = mod(hueDrift + pct * 1.4, 1)
        outS = 0.96
      }
    }
  }

  if (outV < 0.01) {
    hsv(0, 0, 0)
    return
  }

  hsv(outH, outS, pow(clamp(outV, 0, 1), 1.45))
}
