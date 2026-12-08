/*
  37 - Crystal - Jake's Rainbow Chaos (Glitch-Strobe Chaos Engine) [Party / Showcase]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  High-contrast, unpredictable rainbow chaos — NO constant bright twinkling wash:
  Randomly snaps every 0.25-1.1s between 6 distinct wild chaos modes separated by
  true pitch-black gaps so every strobe, whip, glitch slice, and slam hits like lightning!
*/

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs)

var chaos = 0.85
var speed = 0.80
var strobeAmt = 0.85

export function sliderChaos(v) { chaos = clamp(v, 0, 1) }
export function sliderSpeed(v) { speed = clamp(v, 0, 1) }
export function sliderStrobe(v) { strobeAmt = clamp(v, 0, 1) }

// Chaos mode state machine:
// 0 = Blackout Strobe Blitz   1 = Hyper-Sweep Rainbow Whip   2 = Teleporting Glitch Slices
// 3 = Crown vs Base Slam      4 = Random Center Supernova    5 = Sudden Blackout Beat
var mode = 0
var modeTimer = 0.4
var subTimer = 0
var flashOn = 0
var flashHue = 0
var flashZone = 0

var whipPos = 0
var whipDir = 1
var whipHue = 0

var NUM_SLICES = 4
var slPos = array(NUM_SLICES)
var slVel = array(NUM_SLICES)
var slW = array(NUM_SLICES)
var slHue = array(NUM_SLICES)
for (var s = 0; s < NUM_SLICES; s++) {
  slPos[s] = random(1)
  slVel[s] = (random(1) < 0.5 ? 1 : -1) * (1.2 + random(2.2))
  slW[s] = 0.04 + random(0.06)
  slHue[s] = random(1)
}

var novaCenter = 0.5
var novaRad = 0
var novaHue = 0
var hueSpin = random(1)

function pickNextMode() {
  var r = random(1)
  if (r < 0.14) {
    // Mode 5: sudden pitch-black drop right before the next slam!
    mode = 5
    modeTimer = 0.10 + random(0.18)
  } else {
    mode = floor(random(5))
    modeTimer = mix(0.95, 0.28, chaos) * (0.55 + random(1.0))
  }
  subTimer = 0
  flashOn = 1
  flashHue = random(1)
  flashZone = floor(random(3))
  whipPos = (random(1) < 0.5) ? 0.0 : 1.0
  whipDir = (whipPos < 0.5) ? 1 : -1
  whipHue = random(1)
  novaCenter = 0.15 + random(0.75)
  novaRad = 0.0
  novaHue = random(1)
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  var spd = 0.45 + speed * 1.65
  hueSpin = mod(hueSpin + dt * 0.75 * spd, 1)

  modeTimer -= dt
  if (modeTimer <= 0) pickNextMode()

  subTimer -= dt
  if (mode == 0) {
    // Mode 0: Brutal Blackout Strobe Blitz (crisp ON/OFF dark separation!)
    if (subTimer <= 0) {
      flashOn = 1 - flashOn
      if (flashOn) {
        flashHue = random(1)
        flashZone = floor(random(4)) // 0=full, 1=lower, 2=crown, 3=striped
        subTimer = mix(0.065, 0.025, speed) * (0.6 + random(0.8))
      } else {
        subTimer = mix(0.11, 0.035, speed) * (0.6 + random(0.9))
      }
    }
  } else if (mode == 1) {
    // Mode 1: Hyper-Sweep Rainbow Whip bouncing violently end-to-end
    whipPos += whipDir * dt * (2.6 + speed * 3.8)
    whipHue = mod(whipHue + dt * 1.6, 1)
    if (whipPos >= 1.0) { whipPos = 1.0; whipDir = -1; whipHue = random(1) }
    if (whipPos <= 0.0) { whipPos = 0.0; whipDir = 1; whipHue = random(1) }
  } else if (mode == 2) {
    // Mode 2: Smooth high-speed ricocheting rainbow slices (silky 90 FPS motion, zero freezing!)
    flashOn = 1
    var sliceSpd = 0.65 + speed * 1.35
    for (var s = 0; s < NUM_SLICES; s++) {
      slPos[s] += slVel[s] * sliceSpd * dt
      slHue[s] = mod(slHue[s] + dt * 1.4, 1)
      if (slPos[s] > 1.0) { slPos[s] = 1.0; slVel[s] = -abs(slVel[s]); slHue[s] = random(1) }
      if (slPos[s] < 0.0) { slPos[s] = 0.0; slVel[s] = abs(slVel[s]); slHue[s] = random(1) }
    }
    if (subTimer <= 0) {
      var pick = floor(random(NUM_SLICES))
      slVel[pick] = (random(1) < 0.5 ? 1 : -1) * (1.4 + random(2.4))
      slHue[pick] = random(1)
      subTimer = 0.14 + random(0.16)
    }
  } else if (mode == 3) {
    // Mode 3: Crown vs Base Slam (alternating blinding hits with black beats)
    if (subTimer <= 0) {
      flashOn = 1 - flashOn
      if (flashOn) {
        flashZone = 1 - flashZone
        flashHue = random(1)
        subTimer = mix(0.08, 0.03, speed)
      } else {
        subTimer = mix(0.09, 0.03, speed)
      }
    }
  } else if (mode == 4) {
    // Mode 4: Random-Center Rainbow Supernova Shockwaves
    novaRad += dt * (1.8 + speed * 2.8)
    if (novaRad > 0.75) {
      novaCenter = 0.12 + random(0.80)
      novaRad = 0
      novaHue = random(1)
    }
  }
}

export function render(index) {
  var pct = index / pixelCount

  if (mode == 5) {
    hsv(0, 0, 0)
    return
  }

  if (mode == 0) {
    if (!flashOn || strobeAmt < 0.05) { hsv(0, 0, 0); return }
    var hit = (flashZone == 0)
      || (flashZone == 1 && pct < CROWN)
      || (flashZone == 2 && pct >= CROWN)
      || (flashZone == 3 && ((index + floor(hueSpin * 50)) % 6 < 2))
    if (!hit) { hsv(0, 0, 0); return }
    var isWhite = (flashZone == 0 && random(1) < 0.25)
    hsv(mod(flashHue + pct * 1.4, 1), isWhite ? 0.10 : 1.0, strobeAmt)
    return
  }

  if (mode == 1) {
    var d = abs(pct - whipPos)
    if (d < 0.14) {
      var v = pow(1.0 - d / 0.14, 1.8)
      hsv(mod(whipHue + d * 2.2, 1), d < 0.03 ? 0.12 : 1.0, v)
      return
    }
    hsv(0, 0, 0)
    return
  }

  if (mode == 2) {
    for (var s = 0; s < NUM_SLICES; s++) {
      var ds = abs(pct - slPos[s])
      if (ds < slW[s]) {
        var sv = pow(1.0 - ds / slW[s], 0.7)
        hsv(mod(slHue[s] + ds * 1.5, 1), (s == 0 && ds < slW[s] * 0.3) ? 0.15 : 1.0, sv)
        return
      }
    }
    hsv(0, 0, 0)
    return
  }

  if (mode == 3) {
    if (!flashOn) { hsv(0, 0, 0); return }
    var inZone = (flashZone == 0) ? (pct < CROWN) : (pct >= CROWN)
    if (!inZone) { hsv(0, 0, 0); return }
    hsv(mod(flashHue + pct * 0.9, 1), 0.95, 1.0)
    return
  }

  if (mode == 4) {
    var dn = abs(abs(pct - novaCenter) - novaRad)
    if (dn < 0.08) {
      var nv = pow(1.0 - dn / 0.08, 1.6) * clamp(1.0 - novaRad * 1.1, 0.15, 1.0)
      hsv(mod(novaHue + novaRad * 1.8 + dn * 2.0, 1), dn < 0.02 ? 0.10 : 1.0, nv)
      return
    }
    hsv(0, 0, 0)
    return
  }

  hsv(0, 0, 0)
}
