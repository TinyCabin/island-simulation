# Visual overhaul D: island → atmosphere → flora

Mechanics frozen. Order: Stage 1 island scale, Stage 2 atmosphere, Stage 3 flora animation.

## Stage 1 — island
- `islandRadius` 75 → **92**, `terrainSegments` 240 → **280**
- Camera, fog, shadows, rain volume scaled to the new radius
- Decor: Kenney `kenney_rock.glb` + `kenney_grass.glb` instead of primitive cones/dodecahedra

## Stage 2 — atmosphere
- Three.js `Sky` dome; sun elevation from visual day cycle (`simTime`, no sim effect)
- Climate + weather tint (arid/humid/cold/storm/snow)
- Water: slightly stronger ripple; storm darkens water
- Fog near/far follows day + rain

## Stage 3 — flora
- Kenney trees: whole-plant wind lean + extra crown sway
- Leaf fall: fade/tumble; denser when dropping
- Sapling/adult scale already comes from sim `SCALE` — keep it

## Out of scope
Weather chase, soil evolve, lakes fill, fitness, planting rules.
