import * as THREE from 'three';

function bake(geo, { y = 0, sx = 1, sy = 1, sz = 1 } = {}) {
  geo.translate(0, y, 0);
  geo.scale(sx, sy, sz);
  geo.computeVertexNormals();
  return geo;
}

function expandBox(box, geo) {
  geo.computeBoundingBox();
  box.union(geo.boundingBox);
}

/** Gałąź: cylinder od (0,y,0) w kierunku yaw/pitch. */
function branchGeo({ y, yaw, pitch, len, r0 = 0.035, r1 = 0.018, segs = 6 }) {
  const g = new THREE.CylinderGeometry(r1, r0, len, segs);
  g.translate(0, len * 0.5, 0);
  g.rotateZ(pitch);
  g.rotateY(yaw);
  g.translate(0, y, 0);
  g.computeVertexNormals();
  return g;
}

export function treeKindForSpecies(cfg) {
  if (cfg.key === 'pine') return 'pine';
  if (cfg.key === 'palm') return 'palm';
  if (cfg.key === 'acacia') return 'acacia';
  if (cfg.key === 'cactus') return 'cactus';
  if (cfg.layer === 'shrub') return 'bush';
  return 'oak';
}

/** { trunk, branches[], crowns[] } — branches zostają po zrzucie liści. */
export function buildTreeParts(kind) {
  switch (kind) {
    case 'pine':
      return buildPine();
    case 'palm':
      return buildPalm();
    case 'acacia':
      return buildAcacia();
    case 'bush':
      return buildBush();
    case 'cactus':
      return buildCactus();
    case 'oak':
    default:
      return buildOak();
  }
}

function buildOak() {
  const trunk = bake(new THREE.CylinderGeometry(0.06, 0.11, 0.5, 12), { y: 0.25 });
  const branches = [
    branchGeo({ y: 0.42, yaw: 0.2, pitch: 0.95, len: 0.28, r0: 0.032 }),
    branchGeo({ y: 0.48, yaw: 2.1, pitch: 1.05, len: 0.32, r0: 0.03 }),
    branchGeo({ y: 0.55, yaw: 3.8, pitch: 0.85, len: 0.26, r0: 0.028 }),
    branchGeo({ y: 0.5, yaw: 5.0, pitch: 1.15, len: 0.22, r0: 0.025 }),
    branchGeo({ y: 0.62, yaw: 1.1, pitch: 0.7, len: 0.2, r0: 0.022 }),
    branchGeo({ y: 0.58, yaw: 4.2, pitch: 0.75, len: 0.18, r0: 0.02 }),
  ];
  const crowns = [
    bake(new THREE.IcosahedronGeometry(0.26, 1), { y: 0.62, sx: 1.25, sy: 0.9, sz: 1.2 }),
    bake(new THREE.IcosahedronGeometry(0.2, 1), { y: 0.78, sx: 1.1, sy: 0.85, sz: 1.05 }),
    bake(new THREE.IcosahedronGeometry(0.14, 1), { y: 0.92, sx: 0.95, sy: 0.8, sz: 0.95 }),
  ];
  return normalizeParts(trunk, branches, crowns);
}

function buildPine() {
  const trunk = bake(new THREE.CylinderGeometry(0.045, 0.085, 0.62, 10), { y: 0.31 });
  const branches = [];
  for (let tier = 0; tier < 4; tier++) {
    const y = 0.28 + tier * 0.14;
    for (let i = 0; i < 5; i++) {
      const yaw = (i / 5) * Math.PI * 2 + tier * 0.35;
      branches.push(branchGeo({
        y,
        yaw,
        pitch: 1.15 - tier * 0.08,
        len: 0.16 - tier * 0.02,
        r0: 0.018,
        r1: 0.008,
      }));
    }
  }
  const crowns = [
    bake(new THREE.ConeGeometry(0.32, 0.34, 10), { y: 0.48 }),
    bake(new THREE.ConeGeometry(0.25, 0.3, 10), { y: 0.68 }),
    bake(new THREE.ConeGeometry(0.16, 0.28, 9), { y: 0.88 }),
  ];
  return normalizeParts(trunk, branches, crowns);
}

function buildPalm() {
  const trunk = bake(new THREE.CylinderGeometry(0.045, 0.075, 0.75, 10), { y: 0.375 });
  const branches = [];
  const crowns = [];
  for (let i = 0; i < 7; i++) {
    const ang = (i / 7) * Math.PI * 2;
    // Szypułka liścia zostaje (branch), blaszka = crown
    branches.push(branchGeo({
      y: 0.78,
      yaw: ang,
      pitch: 1.05,
      len: 0.22,
      r0: 0.018,
      r1: 0.01,
      segs: 5,
    }));
    const frond = new THREE.ConeGeometry(0.07, 0.4, 6);
    frond.rotateZ(1.15);
    frond.rotateY(ang);
    frond.translate(Math.cos(ang) * 0.28, 0.72, Math.sin(ang) * 0.28);
    frond.computeVertexNormals();
    crowns.push(frond);
  }
  return normalizeParts(trunk, branches, crowns);
}

function buildAcacia() {
  const trunk = bake(new THREE.CylinderGeometry(0.045, 0.08, 0.55, 10), { y: 0.275 });
  const branches = [
    branchGeo({ y: 0.5, yaw: 0.3, pitch: 1.35, len: 0.35, r0: 0.028 }),
    branchGeo({ y: 0.52, yaw: 2.4, pitch: 1.4, len: 0.38, r0: 0.03 }),
    branchGeo({ y: 0.48, yaw: 4.0, pitch: 1.3, len: 0.32, r0: 0.026 }),
    branchGeo({ y: 0.55, yaw: 5.2, pitch: 1.25, len: 0.28, r0: 0.024 }),
  ];
  const crowns = [
    bake(new THREE.SphereGeometry(0.38, 14, 10), { y: 0.68, sx: 1.65, sy: 0.28, sz: 1.65 }),
    bake(new THREE.SphereGeometry(0.2, 12, 8), { y: 0.76, sx: 1.3, sy: 0.22, sz: 1.3 }),
  ];
  return normalizeParts(trunk, branches, crowns);
}

function buildBush() {
  const trunk = bake(new THREE.CylinderGeometry(0.035, 0.05, 0.16, 8), { y: 0.08 });
  const branches = [
    branchGeo({ y: 0.14, yaw: 0.5, pitch: 0.9, len: 0.16, r0: 0.02 }),
    branchGeo({ y: 0.16, yaw: 2.5, pitch: 1.0, len: 0.18, r0: 0.018 }),
    branchGeo({ y: 0.15, yaw: 4.2, pitch: 0.95, len: 0.15, r0: 0.017 }),
  ];
  const crowns = [
    bake(new THREE.IcosahedronGeometry(0.28, 1), { y: 0.36, sx: 1.25, sy: 0.8, sz: 1.2 }),
    bake(new THREE.IcosahedronGeometry(0.18, 1), { y: 0.5, sx: 1.05, sy: 0.75, sz: 1.0 }),
  ];
  return normalizeParts(trunk, branches, crowns);
}

/** Saguaro: pień + ramiona z „łokciem”. */
function buildCactus() {
  const trunk = bake(new THREE.CylinderGeometry(0.1, 0.12, 0.78, 14), { y: 0.39 });
  // Żebra wizualne — cienkie wałki na pniu (jako branch, kolor jak trunk)
  const ribs = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = new THREE.CylinderGeometry(0.012, 0.012, 0.72, 5);
    rib.translate(Math.cos(a) * 0.105, 0.39, Math.sin(a) * 0.105);
    rib.computeVertexNormals();
    ribs.push(rib);
  }

  // Lewe ramię
  const armLvert = new THREE.CylinderGeometry(0.055, 0.06, 0.22, 10);
  armLvert.translate(-0.22, 0.42, 0);
  const armLup = new THREE.CylinderGeometry(0.05, 0.055, 0.28, 10);
  armLup.translate(-0.22, 0.58, 0);
  // Prawe
  const armRvert = new THREE.CylinderGeometry(0.05, 0.055, 0.18, 10);
  armRvert.translate(0.2, 0.5, 0);
  const armRup = new THREE.CylinderGeometry(0.048, 0.05, 0.24, 10);
  armRup.translate(0.2, 0.64, 0);

  [armLvert, armLup, armRvert, armRup].forEach((g) => g.computeVertexNormals());

  // Kaktus: wszystko „branch” (zostaje), małe tipy jako crown (opcjonalnie)
  const tips = [
    bake(new THREE.SphereGeometry(0.055, 8, 6), { y: 0.8 }),
    bake(new THREE.SphereGeometry(0.045, 8, 6), { y: 0.74, sx: 1, sy: 1, sz: 1 }),
  ];
  tips[1].translate(-0.22, 0, 0);
  const tipR = bake(new THREE.SphereGeometry(0.042, 8, 6), { y: 0.78 });
  tipR.translate(0.2, 0, 0);

  return normalizeParts(
    trunk,
    [...ribs, armLvert, armLup, armRvert, armRup],
    [tips[0], tips[1], tipR],
  );
}

function normalizeParts(trunk, branches, crowns) {
  const box = new THREE.Box3();
  expandBox(box, trunk);
  for (const g of branches) expandBox(box, g);
  for (const g of crowns) expandBox(box, g);
  const size = box.getSize(new THREE.Vector3());
  const scale = 1 / Math.max(size.y, 1e-6);
  const midX = (box.min.x + box.max.x) * 0.5;
  const midZ = (box.min.z + box.max.z) * 0.5;

  const xf = (geo) => {
    const g = geo.clone();
    g.translate(-midX, -box.min.y, -midZ);
    g.scale(scale, scale, scale);
    g.computeBoundingBox();
    g.computeVertexNormals();
    return g;
  };

  return {
    trunk: xf(trunk),
    branches: branches.map(xf),
    crowns: crowns.map(xf),
  };
}
