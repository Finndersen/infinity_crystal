/*
  09 - Sound: Bass-Fed Swarm (Hyper-Millipede) [Party / Sound-Reactive]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.
  Requires: Pixelblaze Sensor Expansion Board.

  Inspired by your cobalt-pod video & Millipede! During quiet passages, short
  deep-cobalt dashes glide calmly inside dark smoked glass. As music swells,
  pods accelerate, glow hot magenta, and flash crisp cyan/white on bass peaks
  while staying distinct glowing segments (noise-gated AGC prevents silence
  from winding up into bright white waves).
*/

export var frequencyData = array(32)
export var energyAverage = 0
export var light = -1

var sensitivity = 0.5
var baseSpeed = 0.45
var contrast = 0.65

export function sliderSensitivity(v) { sensitivity = 0.1 + v * 0.9 }
export function sliderBaseSpeed(v) { baseSpeed = 0.15 + v * 0.85 }
export function sliderContrast(v) { contrast = v }

// Noise-gated PI AGC (tuned for enclosed-base mic; never winds up on silence!)
var NOISE_FLOOR = 0.0003
var agcI = 45
var gain = 45
var avgEng = 0.08

var energySmooth = 0
var bassSmooth = 0
var prevBass = 0
var kickFlash = 0
var phase = 0

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)

  var bassRaw = 0
  var engRaw = 0
  if (light != -1) {
    bassRaw = (frequencyData[0] + frequencyData[1] + frequencyData[2] + frequencyData[3]) * 0.25
    engRaw = energyAverage
  } else {
    var swell = wave(time(0.08))
    engRaw = pow(swell, 2.5) * 0.04
    bassRaw = engRaw * 1.1
  }

  // Subtract ambient mic noise floor so quiet rooms stay genuinely quiet
  var cleanEng = max(0, engRaw - NOISE_FLOOR)
  var cleanBass = max(0, bassRaw - NOISE_FLOOR * 0.8)

  // Only adjust AGC when real audio is present; in silence, relax gently to neutral gain
  if (cleanEng > 0.0002) {
    var err = 0.45 - avgEng
    agcI = clamp(agcI + err * dt * 18, 5, 320)
    gain = clamp(agcI + err * 10, 5, 360)
  } else {
    agcI = mix(agcI, 45, clamp(dt * 0.5, 0.005, 0.1))
    gain = agcI
  }

  var scale = gain * (0.4 + sensitivity * 3.2)
  var eng = clamp(cleanEng * scale, 0, 1.0)
  var bass = clamp(cleanBass * scale * 1.4, 0, 1.0)
  avgEng = mix(avgEng, eng, clamp(dt * 2.5, 0.01, 0.3))

  // Fast rise on swells, smooth cinematic release back to dark cobalt
  energySmooth = (eng > energySmooth)
    ? mix(energySmooth, eng, 0.38)
    : mix(energySmooth, eng, clamp(dt * 3.5, 0.01, 0.35))
  bassSmooth = (bass > bassSmooth)
    ? mix(bassSmooth, bass, 0.45)
    : mix(bassSmooth, bass, clamp(dt * 4.5, 0.02, 0.4))

  // Kick transient for crisp white-cyan glint ONLY on real hits (never stuck white!)
  var bassJump = bass - prevBass
  if (bassJump > 0.16 && bass > 0.25) {
    kickFlash = min(1, max(kickFlash, bassJump * 2.2))
  }
  prevBass = mix(prevBass, bass, 0.4)
  kickFlash = max(0, kickFlash - dt * 5.0)

  // Gentle cruise when quiet, snappy acceleration on music
  var vel = 0.25 * baseSpeed + pow(energySmooth, 1.4) * 1.05 + bassSmooth * 0.45
  phase = mod(phase + dt * vel, 1)
}

export function render(index) {
  var pct = index / pixelCount

  // 7 distinct glowing millipede pods along the crystal height
  var segPos = mod(pct * 7.0 - phase, 1)

  // Contrast directly controls pod tightness & dark-gap separation!
  // Low contrast = fuller, softer pods; High contrast = tight crisp dashes with wide dark gaps
  var e = clamp(energySmooth, 0, 1)
  var minDuty = mix(0.36, 0.14, contrast)
  var maxDuty = mix(0.76, 0.44, contrast)
  var duty = mix(minDuty, maxDuty, pow(e, 1.2))

  var pod = 0
  if (segPos < duty) {
    var u = segPos / duty
    pod = sin(u * PI)
    pod = pow(pod, mix(0.7, 1.9, contrast))
  }

  if (pod < 0.01) {
    hsv(0, 0, 0)
    return
  }

  // Color journey:
  // Quiet (0..0.5): Deep Cobalt Blue (0.65) -> Electric Violet/Magenta (0.87)
  // Loud  (0.5..1): Hot Magenta (0.87) -> Electric Cyan/Aqua (0.52)
  var hue, sat, val
  if (e < 0.5) {
    var k = e / 0.5
    hue = mix(0.65, 0.87, k) + pct * 0.03
    sat = mix(0.98, 0.90, k)
    val = pod * mix(0.35, 0.85, k)
  } else {
    var k2 = (e - 0.5) / 0.5
    hue = mix(0.87, 0.52, k2) + sin(pct * PI2 * 2) * 0.025
    sat = mix(0.90, 0.58, k2)
    val = pod * mix(0.85, 1.0, k2)
  }

  // Crisp white-hot core ONLY on beat transients (kickFlash), never permanently white
  sat = clamp(sat - pow(pod, 2.5) * kickFlash * 0.72, 0.08, 1)
  hsv(mod(hue, 1), sat, pow(clamp(val, 0, 1), 1.6))
}
