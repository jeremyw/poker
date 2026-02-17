#!/bin/bash
# Setup script to copy Kenney assets into the poker project
# Run from the poker/ directory

KENNEY_BASE="/Users/jer/Downloads/Kenney Game Assets All-in-1 3.3.0/2D assets"

echo "Copying Kenney assets for Poker game..."

# Cards (large PNGs)
echo "  Cards..."
cp "$KENNEY_BASE/Playing Cards Pack/PNG/Cards (large)/"*.png assets/cards/ 2>/dev/null
echo "    $(ls assets/cards/ | wc -l | tr -d ' ') files"

# Chips
echo "  Chips..."
cp "$KENNEY_BASE/Boardgame Pack/PNG/Chips/"*.png assets/chips/ 2>/dev/null
echo "    $(ls assets/chips/ | wc -l | tr -d ' ') files"

# Characters (Poses HD for each type)
echo "  Characters..."
for char in "Male person" "Male adventurer" "Female person" "Female adventurer" "Robot"; do
    cp "$KENNEY_BASE/Toon Characters Pack 1/$char/PNG/Poses HD/"*.png assets/characters/ 2>/dev/null
done
echo "    $(ls assets/characters/ | wc -l | tr -d ' ') files"

# Emotes (Pixel Style 1)
echo "  Emotes..."
cp "$KENNEY_BASE/Emote Pack/PNG/Pixel/Style 1/"*.png assets/emotes/ 2>/dev/null
echo "    $(ls assets/emotes/ | wc -l | tr -d ' ') files"

# Particles (Transparent PNGs)
echo "  Particles..."
for f in smoke_01 smoke_02 smoke_03 smoke_04 smoke_05 smoke_06 smoke_07 smoke_08 smoke_09 \
         star_01 star_02 star_03 star_04 star_05 \
         circle_01 circle_02 circle_03 \
         spark_01 spark_02 spark_03; do
    cp "$KENNEY_BASE/Particle Pack/PNG (Transparent)/$f.png" assets/particles/ 2>/dev/null
done
echo "    $(ls assets/particles/ | wc -l | tr -d ' ') files"

# Smoke puff frames
echo "  Smoke puffs..."
cp "$KENNEY_BASE/Smoke Particles/PNG/White puff/"*.png assets/smoke/ 2>/dev/null
echo "    $(ls assets/smoke/ | wc -l | tr -d ' ') files"

echo "Done! Asset counts:"
for dir in cards chips characters emotes particles smoke; do
    echo "  $dir: $(ls assets/$dir/ 2>/dev/null | wc -l | tr -d ' ') files"
done
