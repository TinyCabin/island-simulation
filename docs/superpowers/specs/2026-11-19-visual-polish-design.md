# Visual polish A→B→C (mechanics frozen)

## Goal
Enlarge the island so climate/water mechanics are easier to see, then improve atmosphere and flora visuals. **Do not change simulation rules** (weather chase, soil evolve, lakes fill/evaporate, fuzzy).

## Approach
Light scaling + rendering upgrades (option 1). Order: A → B → C.

## Stage A — scale + camera
- `WORLD.islandRadius`: 50 → **75**
- `WORLD.terrainSegments`: 200 → **240**
- Camera: higher start, `maxDistance` ~200, `maxTargetRadius` ~55, fog farther, shadow frustum covers larger island
- Far plane / sun position scaled with radius
- Lakes/basins already use `islandRadius` fractions — no rule changes

## Stage B — atmosphere
- Sky/fog/sun intensity by climate (clear / arid / storm / snow) via `WeatherSystem`
- Shared water tint; light vertex/shader ripple on ocean + lakes
- Fog near/far tuned for radius 75
- No EffectComposer / heavy postprocessing

## Stage C — flora / terrain look
- 2–4 CC0 GLBs (extra tree, rock, grass clump) wired into flora/decor
- Stronger soil color blend / readability of Sand/Rock/Wetland at distance
- No new planting mechanics

## Out of scope
Mechanics, fuzzy rules, plant fitness, basin fill formulas.
