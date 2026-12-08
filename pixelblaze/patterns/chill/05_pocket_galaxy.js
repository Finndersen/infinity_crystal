/*
  05 - Pocket Galaxy (Starfield + Meteors) [Chill Ambient]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  Deep obsidian void filled with slowly breathing ice-blue, silver, and pale-gold
  pinpoint stars—punctuated by rare crisp shooting stars streaking down from the
  diamond apex toward the base with sparkling stardust trails.
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var starDensity = 0.65
var meteorRate = 0.45
var meteorSpeed = 0.50
var nebulaGlow = 0.25

export function sliderStarDensity(v) { starDensity = 0.2 + clamp(v, 0, 1) * 0.8 }
export function sliderMeteorRate(v) { meteorRate = clamp(v, 0, 1) }
export function sliderMeteorSpeed(v) { meteorSpeed = clamp(v, 0, 1) }
export function sliderNebulaGlow(v) { nebulaGlow = clamp(v, 0, 1) }

var MAX_STARS = 34
var stIdx = array(MAX_STARS)
var stPhase = array(MAX_STARS)
var stRate = array(MAX_STARS)
var stHue = array(MAX_STARS)
var stSat = array(MAX_STARS)

var NUM_METEORS = 3
var mActive = array(NUM_METEORS)
var mPos = array(NUM_METEORS)
var mVel = array(NUM_METEORS)
var mHue = array(NUM_METEORS)

var trailV = array(pixelCount)
var trailH = array(pixelCount)
var starV = array(pixelCount)
var starH = array(pixelCount)
var starS = array(pixelCount)

var nebT = 0
var spawnTimer = 1.5

function placeStar(i) {
  stIdx[i] = floor(random(pixelCount))
  stPhase[i] = 0
  stRate[i] = 0.12 + random(0.28)
  // Realistic star temperatures: ice blue, pure diamond white, rare pale gold
  var r = random(1)
  if (r < 0.45) {
    stHue[i] = 0.58 + random(0.06) // ice blue
    stSat[i] = 0.25 + random(0.25)
  } else if (r < 0.82) {
    stHue[i] = 0.62
    stSat[i] = 0.05 // crisp star white
  } else {
    stHue[i] = 0.11 + random(0.03) // pale warm gold
    stSat[i] = 0.35 + random(0.2)
  }
}

for (var i = 0; i < MAX_STARS; i++) {
  placeStar(i)
  stPhase[i] = random(1)
}
for (var m = 0; m < NUM_METEORS; m++) {
  mActive[m] = 0
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  nebT = mod(nebT + dt * 0.08, 256)

  // Clear per-frame star overlay & decay meteor trails smoothly
  var trailDecay = pow(0.03, dt * 2.2)
  for (var p = 0; p < pixelCount; p++) {
    starV[p] = 0
    trailV[p] *= trailDecay
    // Occasional tiny sparkle shimmer inside decaying meteor dust
    if (trailV[p] > 0.04 && trailV[p] < 0.55 && random(1) < 0.06) {
      trailV[p] = min(1, trailV[p] * 1.35)
    }
  }

  // Update breathing starfield
  var count = floor(8 + starDensity * (MAX_STARS - 8))
  for (var i = 0; i < count; i++) {
    stPhase[i] += stRate[i] * dt
    if (stPhase[i] >= 1) {
      placeStar(i)
    }
    // Smooth sine-bell fade in and out (0 -> 1 -> 0)
    var env = sin(stPhase[i] * PI)
    var v = pow(env, 2.2)
    var idx = clamp(stIdx[i], 0, pixelCount - 1)
    if (v > starV[idx]) {
      starV[idx] = v
      starH[idx] = stHue[i]
      starS[idx] = clamp(stSat[i] * (1 - v * 0.5), 0, 1)
    }
  }

  // Spawn occasional meteors streaking down from the diamond apex (1.0 -> 0.0)
  if (meteorRate > 0.03) {
    spawnTimer -= dt
    if (spawnTimer <= 0) {
      for (var m = 0; m < NUM_METEORS; m++) {
        if (mActive[m] == 0) {
          mActive[m] = 1
          mPos[m] = 1.0
          mVel[m] = -(0.55 + random(0.65)) * (0.25 + meteorSpeed * 1.50)
          mHue[m] = (random(1) < 0.7) ? (0.55 + random(0.08)) : 0.85
          break
        }
      }
      var avgGap = mix(10.0, 1.2, meteorRate)
      spawnTimer = avgGap * (0.5 + random(1.0))
    }
  }

  // Advance meteors & paint smooth anti-aliased head onto trail buffer
  for (var m = 0; m < NUM_METEORS; m++) {
    if (mActive[m] == 1) {
      var prevPos = mPos[m]
      mPos[m] += mVel[m] * dt

      // Fill every LED crossed during this frame so fast meteors never skip pixels
      var iStart = clamp(floor(mPos[m] * (pixelCount - 1)), 0, pixelCount - 1)
      var iEnd = clamp(ceil(prevPos * (pixelCount - 1)), 0, pixelCount - 1)
      for (var k = iStart; k <= iEnd; k++) {
        trailV[k] = 1.0
        trailH[k] = mHue[m]
      }

      if (mPos[m] < -0.05) {
        mActive[m] = 0
      }
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  // Optional whisper-faint deep indigo/teal nebula cloud behind the stars
  var nebV = 0
  var nebH = 0.68
  if (nebulaGlow > 0.02) {
    var n = perlin(pct * 2.5, nebT, 2.1, 17)
    nebV = pow(clamp(0.45 + n * 0.9, 0, 1), 3.2) * 0.14 * nebulaGlow
    nebH = mix(0.60, 0.78, clamp(0.5 + n, 0, 1))
  }

  var mv = trailV[index]
  var sv = starV[index]

  if (mv >= sv && mv > nebV) {
    // Blazing white meteor head cooling to cyan/violet stardust tail
    var ms = clamp(1.0 - pow(mv, 2.2) * 0.92, 0, 1)
    hsv(trailH[index], ms, pow(mv, 1.6))
  } else if (sv > nebV) {
    hsv(starH[index], starS[index], pow(sv, 1.5))
  } else if (nebV > 0.003) {
    hsv(nebH, 0.85, nebV)
  } else {
    hsv(0, 0, 0)
  }
}
