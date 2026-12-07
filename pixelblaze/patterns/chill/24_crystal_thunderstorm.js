/*
  24 - Crystal Thunderstorm (Storm Cloud, Lightning & Varying Rain) [Chill / Atmospheric]
  Infinity Crystal — 6 parallel strips (3x 60cm lower + 3x 106cm to apex), 1D mode.

  An atmospheric living thunderstorm sculpted to your crystal's exact geometry:
  - Top 31cm Diamond Crown (75..106cm / CROWN..1.0): brooding midnight-indigo & slate-violet
    storm clouds churning slowly with realistic multi-flicker sheet lightning flashes
  - Occasional cloud-to-ground bolt shoots down from the 75cm cloud base to the pedestal
    during peak storm swells!
  - Lower 6-rib body (0..75cm): crisp icy-blue & silver raindrops falling from the cloud base
    with delicate streaks and tiny splash glints at the pedestal (0.0)
  - Storm intensity ebbs and swells organically over time (light drizzle -> raging squall -> calm).
*/

export var energyAverage = 0 // exposed for Auto-Vibe live room sound monitoring
export var frequencyData = array(32)

var CROWN = 75 / 106 // ~0.7075: top diamond crown = last 31cm (~50 LEDs, idx 120..169)

var stormBias = 0.55     // overall storm intensity bias (0 = gentle drizzle, 0.55 = natural cycle, 1 = fierce squall)
var rainSpeed = 0.5      // raindrop fall speed
var lightningAmt = 0.6   // lightning frequency & drama
var cloudBright = 0.18   // cloud brightness (0 = ~1/255 ultra-dim floor, 0.18 = subtle dark grey, 1 = bright)
var autoPalette = 0      // OFF by default for authentic midnight-blue/silver storm; ON for cosmic/neon storms
var paletteDrift = random(1)

export function sliderStormIntensity(v) { stormBias = v }
export function sliderRainSpeed(v) { rainSpeed = v }
export function sliderLightning(v) { lightningAmt = v }
export function sliderCloudBright(v) { cloudBright = v }
export function toggleAutoPalette(v) { autoPalette = v }

// Slow organic weather cycle (varies storm intensity smoothly over ~50-80s)
var weatherT = random(64)
var cloudT = random(64)
var stormIntensity = 0.4 // live 0..1 intensity (drizzle -> heavy squall)

// Falling raindrop pool (detaching from cloud base at CROWN -> falling to pedestal 0.0)
var MAX_DROPS = 26
var dActive = array(MAX_DROPS)
var dPos = array(MAX_DROPS)
var dVel = array(MAX_DROPS)
var dBright = array(MAX_DROPS)
for (var i = 0; i < MAX_DROPS; i++) dActive[i] = 0

// Per-pixel rain trail & base splash buffer
var rainV = array(pixelCount)
var splashV = 0
for (var p = 0; p < pixelCount; p++) rainV[p] = 0

// Multi-behavior lightning engine inside the top 31cm crown + cloud-to-ground bolts
// Strike archetypes:
//   0 = Staccato Multi-Flash (2..5 crisp flickers with clear dark gaps & occasional delayed restrike)
//   1 = Crawling Sheet / Spider Lightning (sweeps across cloud patches over 0.25..0.55s)
//   2 = Distant Heat-Lightning Rumble (soft, broad, muffled glow deep inside the cloud)
//   3 = Cloud-to-Ground Bolt (single or 2-3x restrike down the same jagged channel)
//   4 = Twin-Pocket Alternating Flash (alternates between lower crown & upper apex)
var strikeTimer = 1.4
var strikeType = 0
var flashV = 0           // current lightning flash intensity (0..1)
var flashDecay = 16.0    // per-strike decay rate (fast for crisp multi-flashes, slow for heat rumble)
var flashCenter = 0.85   // localized flash center inside the crown (CROWN..0.98)
var flashWidth = 0.12    // spread of sheet lightning in the cloud
var flashCrawlVel = 0    // nonzero during crawling sheet lightning
var flashCrawlTime = 0   // remaining active crawl duration
var flickerLeft = 0      // remaining sub-flickers / restrikes in current strike
var flickerGap = 0       // dark gap between sub-flickers so each flash reads distinctly
var flickerAlt = 0       // alternates upper/lower crown for twin-pocket strikes
var boltV = 0            // cloud-to-ground lightning bolt illuminating 0..CROWN
var boltPhase = 0
var boltHead = 1.0       // downward leader tip (CROWN -> 0) for crisp downward snap

var dropSpawnAcc = 0

function smoothstep(edge0, edge1, x) {
  var t = clamp((x - edge0) / max(edge1 - edge0, 0.0001), 0, 1)
  return t * t * (3 - 2 * t)
}

function spawnDrop() {
  for (var i = 0; i < MAX_DROPS; i++) {
    if (dActive[i] == 0) {
      dActive[i] = 1
      // Form & detach softly from the misty underside of the 75cm storm cloud
      dPos[i] = CROWN + random(0.02)
      var spdMul = (0.16 + rainSpeed * 1.15) * (0.75 + stormIntensity * 0.4)
      // Start slow like a real drip detaching, then accelerate gently under gravity
      dVel[i] = -(0.03 + random(0.09)) * spdMul
      dBright[i] = 0.42 + random(0.46) * (0.68 + stormIntensity * 0.32)
      return
    }
  }
}

function triggerNewStrike() {
  var r = random(1)
  flashCrawlVel = 0
  flashCrawlTime = 0

  // Pick a varied strike archetype weighted by stormIntensity
  var boltChance = (0.10 + stormIntensity * 0.16) * lightningAmt
  if (r < boltChance) {
    // Type 3: Cloud-to-Ground Bolt (often with 1..2 rapid restrikes down the same channel!)
    strikeType = 3
    flashCenter = CROWN + 0.04 + random(0.12)
    flashWidth = 0.12 + random(0.10)
    flashV = 0.90 + random(0.10)
    flashDecay = 18.0
    boltV = 1.0
    boltPhase = random(1)
    boltHead = CROWN
    // 60% chance of 1..2 dramatic restrikes on the same jagged bolt
    flickerLeft = (random(1) < 0.60) ? (1 + floor(random(1.8))) : 0
    flickerGap = 0.09 + random(0.11)
  } else if (r < boltChance + 0.38) {
    // Type 0: Staccato Multi-Flash (2..5 crisp flashes with real dark pauses between them)
    strikeType = 0
    flashCenter = CROWN + 0.04 + random(0.95 - CROWN - 0.04)
    flashWidth = 0.07 + random(0.11)
    flashV = 0.78 + random(0.22)
    flashDecay = 20.0
    flickerLeft = 1 + floor(random(3.6)) // 1..4 additional flashes (2..5 total!)
    flickerGap = 0.075 + random(0.10)
  } else if (r < boltChance + 0.58) {
    // Type 1: Crawling Sheet / Spider Lightning sweeping across the crown
    strikeType = 1
    var goUp = random(1) < 0.5
    flashCenter = goUp ? (CROWN + 0.03) : 0.96
    flashCrawlVel = goUp ? (0.48 + random(0.45)) : -(0.48 + random(0.45))
    flashCrawlTime = 0.24 + random(0.28)
    flashWidth = 0.06 + random(0.07)
    flashV = 0.75 + random(0.25)
    flashDecay = 11.0
    // Occasional follow-up crackle after the crawl finishes
    flickerLeft = (random(1) < 0.45) ? 1 : 0
    flickerGap = flashCrawlTime + 0.08 + random(0.10)
  } else if (r < boltChance + 0.80) {
    // Type 2: Distant Heat-Lightning Rumble (softer, wider, muffled cloud glow)
    strikeType = 2
    flashCenter = CROWN + 0.06 + random(0.92 - CROWN - 0.06)
    flashWidth = 0.14 + random(0.14)
    flashV = 0.34 + random(0.28)
    flashDecay = 5.5
    flickerLeft = (random(1) < 0.50) ? 1 : 0
    flickerGap = 0.20 + random(0.18)
  } else {
    // Type 4: Twin-Pocket Alternating Flash (lower cloud belly <-> upper apex)
    strikeType = 4
    flickerAlt = (random(1) < 0.5) ? 0 : 1
    flashCenter = flickerAlt ? (CROWN + 0.05 + random(0.07)) : (0.88 + random(0.08))
    flashWidth = 0.08 + random(0.08)
    flashV = 0.80 + random(0.20)
    flashDecay = 19.0
    flickerLeft = 2 + floor(random(2.2)) // 3..4 alternating bursts
    flickerGap = 0.085 + random(0.095)
  }
}

function triggerSubFlicker() {
  if (strikeType == 3) {
    // Cloud-to-ground restrike down the SAME bolt channel (slightly varying intensity)
    flashV = 0.72 + random(0.28)
    flashDecay = 18.0
    boltV = 0.75 + random(0.25)
    boltHead = 0.0 // restrike lights the ionized channel instantaneously!
    flickerGap = (random(1) < 0.3) ? (0.16 + random(0.12)) : (0.08 + random(0.08))
  } else if (strikeType == 4) {
    // Alternate between lower cloud belly and upper crown apex
    flickerAlt = 1 - flickerAlt
    flashCenter = flickerAlt ? (CROWN + 0.05 + random(0.07)) : (0.87 + random(0.09))
    flashWidth = 0.07 + random(0.09)
    flashV = 0.65 + random(0.35)
    flashDecay = 19.0
    flickerGap = 0.08 + random(0.10)
  } else if (strikeType == 2) {
    // Second muffled heat-lightning swell
    flashCenter = clamp(flashCenter + (random(0.14) - 0.07), CROWN + 0.04, 0.96)
    flashWidth = 0.14 + random(0.14)
    flashV = 0.28 + random(0.26)
    flashDecay = 5.0
    flickerGap = 0.18 + random(0.16)
  } else {
    // Type 0 (or post-crawl crackle): crisp staccato sub-flash with slight spatial shift
    flashCenter = clamp(flashCenter + (random(0.12) - 0.06), CROWN + 0.03, 0.97)
    flashWidth = 0.06 + random(0.12) * (0.6 + stormIntensity * 0.5)
    // Vary sub-flash intensity (sometimes dim flicker, sometimes blinding peak!)
    flashV = (random(1) < 0.35) ? (0.90 + random(0.10)) : (0.42 + random(0.45))
    flashDecay = 20.0
    // Occasional longer 0.18..0.28s "double-take" pause before a final restrike
    flickerGap = (random(1) < 0.28) ? (0.17 + random(0.12)) : (0.075 + random(0.085))
  }
}

export function beforeRender(delta) {
  var dt = min(delta / 1000, 0.1)
  if (autoPalette) paletteDrift = mod(paletteDrift + dt * 0.009, 1)

  // 1. Evolve organic weather wave (slowly swells between light drizzle and heavy squall)
  weatherT = mod(weatherT + dt * 0.032, 256)
  cloudT = mod(cloudT + dt * (0.14 + stormIntensity * 0.16), 256)

  var waveRaw = 0.5 + 0.5 * perlin(weatherT, 1.7, 0.5, 19)
  // Blend organic weather ebb/flow with user's Storm Intensity slider
  stormIntensity = clamp(mix(waveRaw * 0.65, 0.35 + waveRaw * 0.65, stormBias) * (0.35 + stormBias * 1.15), 0.08, 1.0)

  // 2. Crisp short teardrop trails (distinct dripping droplets with dark space between)
  var rainDecay = pow(0.004, dt * (2.6 + rainSpeed * 3.8))
  for (var p = 0; p < pixelCount; p++) {
    rainV[p] *= rainDecay
  }
  splashV = max(0, splashV - dt * 7.0)

  // 3. Spawn subtle, spaced-out drips governed by live stormIntensity
  var dropsPerSec = mix(0.45, 4.8, pow(stormIntensity, 1.35)) * (0.45 + rainSpeed * 0.85)
  dropSpawnAcc += dropsPerSec * dt * (0.55 + random(0.9))
  if (dropSpawnAcc >= 1.0) {
    dropSpawnAcc -= 1.0
    spawnDrop()
  }

  // 4. Advance falling raindrops with natural dripping gravity acceleration
  var grav = 0.09 + rainSpeed * 0.85
  for (var i = 0; i < MAX_DROPS; i++) {
    if (dActive[i] == 1) {
      var prevP = dPos[i]
      dVel[i] -= grav * dt
      dPos[i] += dVel[i] * dt

      if (dPos[i] <= 0.0) {
        dActive[i] = 0
        // Subtle water-drop splash glint at the pedestal base
        splashV = min(1.0, max(splashV, dBright[i] * 0.72))
      } else {
        var i0 = clamp(floor(min(prevP, dPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
        var i1 = clamp(ceil(max(prevP, dPos[i]) * (pixelCount - 1)), 0, pixelCount - 1)
        for (var k = i0; k <= i1; k++) {
          if (dBright[i] > rainV[k]) rainV[k] = dBright[i]
        }
      }
    }
  }

  // 5. Multi-behavior lightning engine
  if (flashCrawlTime > 0) {
    // Crawling sheet lightning sweeps across the crown with organic electric shimmer
    flashCrawlTime = max(0, flashCrawlTime - dt)
    flashCenter = clamp(flashCenter + flashCrawlVel * dt, CROWN + 0.02, 0.98)
    flashV = clamp(0.42 + 0.52 * wave(cloudT * 42.0 + flashCenter * 18.0) * (0.45 + random(0.55)), 0, 1)
    if (flashCrawlTime <= 0) flashCrawlVel = 0
  } else {
    flashV = max(0, flashV - dt * flashDecay)
  }

  // Cloud-to-ground bolt downward leader snap (~35ms top-to-base) + crisp decay
  if (boltV > 0) {
    boltHead = max(0, boltHead - dt * 18.0)
    boltV = max(0, boltV - dt * 14.0)
  }

  if (flickerLeft > 0) {
    flickerGap -= dt
    if (flickerGap <= 0) {
      flickerLeft--
      triggerSubFlicker()
    }
  } else if (lightningAmt > 0.04) {
    strikeTimer -= dt
    if (strikeTimer <= 0) {
      triggerNewStrike()
      // Time until next storm event shrinks dramatically during heavy squalls
      var baseGap = mix(10.5, 1.4, clamp(stormIntensity * lightningAmt * 1.25, 0, 1))
      strikeTimer = baseGap * (0.40 + random(1.15))
    }
  }
}

export function render(index) {
  var pct = index / pixelCount
  var hueShift = autoPalette ? paletteDrift : 0

  var cloudHue = mod(0.62 + hueShift, 1)       // cool overcast charcoal-slate grey
  var rainHue = mod(0.57 + hueShift, 1)        // crisp watery sky-blue rain
  var lightHue = mod(0.60 + hueShift * 0.3, 1) // crisp electric blue-white lightning

  var outV = 0
  var outH = rainHue
  var outS = 0.85
  var hitFlash = 0

  if (pct >= CROWN) {
    // --- TOP 31cm DIAMOND CROWN (75..106cm): Brooding Patchy Grey Storm Cloud + Lightning ---
    var crownU = (pct - CROWN) / (1 - CROWN) // 0 at cloud base -> 1 at apex

    // 3 compact, out-of-phase drifting cloud puffs across the 31cm crown (crownU 0..1)
    // Pure black (0) between puffs so only ~25-40% of the crown is lit at once (3x dimmer overall!)
    // Puff peaks sit right in Pixelblaze's 1/255..3/255 8-bit sweet spot (v = 0.115..0.175) so they NEVER round down to 0.
    var p1 = 0.18 + 0.64 * wave(cloudT * 0.11)
    var w1 = 0.14 + 0.05 * wave(cloudT * 0.07 + 0.2)
    var a1 = 0.60 + 0.40 * wave(cloudT * 0.09)
    var d1 = abs(crownU - p1) / w1
    var b1 = (d1 < 1) ? pow(1 - d1 * d1, 2) * a1 : 0

    var p2 = 0.14 + 0.72 * wave(cloudT * 0.15 + 0.37)
    var w2 = 0.11 + 0.04 * wave(cloudT * 0.12 + 0.6)
    var a2 = 0.55 + 0.45 * wave(cloudT * 0.13 + 0.50)
    var d2 = abs(crownU - p2) / w2
    var b2 = (d2 < 1) ? pow(1 - d2 * d2, 2) * a2 : 0

    var p3 = 0.12 + 0.76 * wave(cloudT * 0.21 + 0.71)
    var w3 = 0.09 + 0.04 * wave(cloudT * 0.17 + 0.1)
    var a3 = 0.45 + 0.55 * wave(cloudT * 0.19 + 0.25)
    var d3 = abs(crownU - p3) / w3
    var b3 = (d3 < 1) ? pow(1 - d3 * d3, 2) * a3 : 0

    var puffs = clamp(b1 * 0.85 + b2 * 0.75 + b3 * 0.60, 0, 1)
    // Organic wispy modulation so puffs have soft, shifting cloudy edges
    var wisp = 0.78 + 0.22 * (0.5 + 0.5 * perlin(crownU * 5.0 - cloudT * 0.45, cloudT * 0.35, 2.3, 43))
    var cloudEdge = smoothstep(0.0, 0.10, crownU) * (1.0 - 0.12 * smoothstep(0.88, 1.0, crownU))

    // True ultra-dim grey clouds: Pixelblaze hsv() is linear (1/255 = 0.00392)
    // sliderCloudBright = 0 puts puffs right at ~1/255 (0.004); default 0.18 sits at ~0.005..0.018 (1..4/255)
    var cMax = 0.004 + pow(cloudBright, 1.5) * 0.096
    var cloudV = (puffs > 0.10) ? (cloudEdge * (0.004 + puffs * wisp * cMax * (0.75 + stormIntensity * 0.35))) : 0

    outV = cloudV
    // Neutral overcast storm-grey (low saturation = truly grey, not blue-ish!)
    outH = mod(cloudHue + (wisp - 0.88) * 0.04, 1)
    outS = autoPalette ? clamp(0.48 - puffs * 0.16, 0.20, 0.54) : clamp(0.18 - puffs * 0.08, 0.08, 0.20)

    // Sheet / Spider / Heat lightning illuminating the drifting cloud puffs from within
    if (flashV > 0.02) {
      var dL = abs(pct - flashCenter)
      var lSpread = max(0.05, flashWidth)
      var lMask = clamp(1.0 - dL / lSpread, 0, 1)
      // Dense cloud puffs catch the flash brightly; thin smoky gaps catch softer scatter
      var cloudCatch = 0.32 + 0.68 * puffs
      var lv = (pow(lMask, 1.35) * 0.92 + 0.16 * puffs) * flashV * cloudCatch
      if (lv > outV) {
        outV = clamp(lv, 0, 1)
        outH = lightHue
        outS = clamp(0.26 - lv * 0.24, 0.02, 0.36)
        hitFlash = 1
      }
    }
  } else {
    // --- LOWER 6-RIB BODY (0..75cm): Crisp Blue Raindrops + Base Splash + Cloud-to-Ground Bolt ---
    var rv = rainV[index]
    if (rv > 0.01) {
      outV = rv * 0.85 // crisp, clearly brighter than the ultra-dim dark-grey clouds
      outH = mod(rainHue + (1.0 - pct / CROWN) * 0.03, 1)
      outS = clamp(0.82 - rv * 0.20, 0.62, 0.84) // watery sky-blue: clearly blue without looking heavy/dark
    }

    // Subtle shimmering blue puddle splash glint right at the pedestal base (0..4.5%)
    if (splashV > 0.03 && pct < 0.045) {
      var sv = pow(1.0 - pct / 0.045, 2.2) * splashV * 0.42
      if (sv > outV) {
        outV = sv
        outH = mod(rainHue - 0.02, 1)
        outS = 0.58
      }
    }

    // Distant cloud reflection faintly kissing the top of the lower ribs during a flash
    if (flashV > 0.05 && pct > CROWN - 0.14) {
      var spill = pow((pct - (CROWN - 0.14)) / 0.14, 2.2) * flashV * 0.38
      if (spill > outV) {
        outV = spill
        outH = lightHue
        outS = 0.18
      }
    }

    // Dramatic Cloud-to-Ground Lightning Bolt streaking down from 75cm to the pedestal!
    if (boltV > 0.02 && pct >= boltHead) {
      var jag = 0.60 + 0.40 * wave(pct * 19.0 + boltPhase * 7.0)
      var bv = boltV * jag
      if (bv > outV) {
        outV = clamp(bv, 0, 1)
        outH = lightHue
        outS = clamp(0.22 - bv * 0.22, 0.0, 0.30)
        hitFlash = 1
      }
    }
  }

  if (outV < 0.0005) {
    hsv(0, 0, 0)
    return
  }

  // Crown cloud & lightning pass directly to linear hsv() so ultra-dim 1/255..4/255 clouds aren't crushed to 0;
  // lower-body rain & splashes keep a smooth pow(1.45) taper into obsidian dark glass.
  var directGamma = hitFlash || (pct >= CROWN)
  hsv(outH, outS, directGamma ? clamp(outV, 0, 1) : pow(clamp(outV, 0, 1), 1.45))
}
