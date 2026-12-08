#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

push_one() {
  local file="$1"
  local name="$2"
  echo "==> Saving: $name ($file)"
  pbz save "$file" "$name"
  sleep 1
}

push_one "patterns/chill/01_diamond_quartz.js"            "Crystal - Diamond Quartz"
push_one "patterns/chill/02_bioluminescent_swarm.js"      "Crystal - Bioluminescent Swarm"
push_one "patterns/chill/03_molten_opal.js"               "Crystal - Molten Opal"
push_one "patterns/chill/05_pocket_galaxy.js"             "Crystal - Pocket Galaxy"
push_one "patterns/chill/12_prism_sparks.js"              "Crystal - Prism Sparks"
push_one "patterns/chill/17_hypnotic_color_drift.js"      "Crystal - Hypnotic Color Drift"
push_one "patterns/chill/18_crystal_fireworks.js"         "Crystal - Fireworks"
push_one "patterns/chill/20_crystal_hearthfire.js"        "Crystal - Hearthfire"
push_one "patterns/chill/22_prism_obelisk.js"             "Crystal - Prism Obelisk"
push_one "patterns/chill/23_prism_ricochet.js"            "Crystal - Prism Ricochet"
push_one "patterns/chill/24_crystal_thunderstorm.js"      "Crystal - Thunderstorm"
push_one "patterns/chill/26_prism_ascension.js"           "Crystal - Prism Ascension"
push_one "patterns/chill/27_crystal_lava_lamp.js"         "Crystal - Lava Lamp"
push_one "patterns/chill/28_crystal_sandstorm.js"         "Crystal - Sandstorm"
push_one "patterns/chill/29_crystal_aurora.js"            "Crystal - Aurora Borealis"
push_one "patterns/chill/30_crystal_volcano.js"           "Crystal - Volcanic Eruption"
push_one "patterns/chill/31_crystal_waterfall.js"         "Crystal - Waterfall & Mist"
push_one "patterns/chill/32_crystal_abyssal_tide.js"      "Crystal - Abyssal Tide"
push_one "patterns/chill/33_crystal_forest_fireflies.js"  "Crystal - Forest Fireflies"
push_one "patterns/chill/34_crystal_jellyfish.js"         "Crystal - Bioluminescent Jellyfish"
push_one "patterns/chill/35_prism_rings.js"               "Crystal - Ascending Rings"
push_one "patterns/chill/38_rainbow_ants.js"              "Crystal - Rainbow Ants"
push_one "patterns/chill/39_crystal_pendulum.js"          "Crystal - Wave Pendulum"
push_one "patterns/chill/40_orbital_resonance.js"         "Crystal - Orbital Resonance"

push_one "patterns/party/07_sound_quartz_supernova.js"    "Crystal Sound - Quartz Supernova"
push_one "patterns/party/08_sound_crystal_railgun.js"     "Crystal Sound - Railgun"
push_one "patterns/party/09_sound_bass_swarm.js"          "Crystal Sound - Bass Swarm"
push_one "patterns/party/10_sound_drop_stacker.js"        "Crystal Sound - Drop Stacker"
push_one "patterns/party/11_sound_frequency_fountain.js"  "Crystal Sound - Frequency Fountain"
push_one "patterns/party/13_sound_kinetic_sparks.js"      "Crystal Sound - Kinetic Sparks"
push_one "patterns/party/14_sound_spectrum_spire.js"      "Crystal Sound - Spectrum Spire"
push_one "patterns/party/15_sound_ambient_bursts.js"      "Crystal Sound - Ambient Bursts"
push_one "patterns/party/16_sound_spectral_ripples.js"    "Crystal Sound - Spectral Ripples"
push_one "patterns/party/19_sound_chaos_dust.js"          "Crystal Sound - Chaos Dust"
push_one "patterns/party/21_sound_crown_reactor.js"       "Crystal Sound - Crown Reactor"
push_one "patterns/party/25_sound_disco_strobe.js"        "Crystal Sound - Disco Strobe"
push_one "patterns/party/36_sound_symphony_odyssey.js"    "Crystal Sound - Symphony Odyssey"
push_one "patterns/party/37_jakes_rainbow_chaos.js"       "Crystal - Jake's Rainbow Chaos"

echo "Done! All 38 patterns saved to Pixelblaze."
