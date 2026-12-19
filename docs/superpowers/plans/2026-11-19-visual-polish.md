# Plan: Visual polish A→B→C

## Files
- `src/config.js` — `WORLD.islandRadius`, `terrainSegments`
- `src/core/Engine.js` — camera, fog, shadows, defaults scaled
- `src/main.js` — `constrainCamera` max target if hardcoded
- Later B: `WeatherSystem.js`, `Island.js` water materials
- Later C: `public/models/*`, `FloraSystem.js`, `MODELS` / SPECIES

## Task 1 — Stage A
1. Set radius 75, segments 240
2. Scale Engine camera/fog/shadows (~1.5× linear sizes)
3. Wire `constrainCamera(..., radius * 0.73)` from main if needed
4. `node tools/headless-test.mjs` + `npm run build`

## Task 2 — Stage B (after A green)
Climate-driven sky/fog; water ripple; fog distances.

## Task 3 — Stage C
CC0 assets + soil paint readability.
