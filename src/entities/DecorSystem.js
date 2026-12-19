import * as THREE from 'three';
import { Soil } from '../config.js';
import { SeededRandom } from '../utils/random.js';

/**
 * Lekkie dekoracje terenu (skały, kępki) — tylko wizual, bez wpływu na sim.
 */
export class DecorSystem {
  constructor(scene, island, seed) {
    this.scene = scene;
    this.island = island;
    this.group = new THREE.Group();
    scene.add(this.group);
    this.#rebuild(seed);
  }

  rebuild(seed) {
    while (this.group.children.length) {
      const child = this.group.children[0];
      this.group.remove(child);
      child.geometry?.dispose();
      child.material?.dispose();
    }
    this.#rebuild(seed);
  }

  #rebuild(seed) {
    const rng = new SeededRandom((seed ^ 0xdec02) >>> 0);
    this.#scatterRocks(rng, 90);
    this.#scatterTufts(rng, 140);
  }

  #scatterRocks(rng, count) {
    const geo = new THREE.DodecahedronGeometry(1, 0);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6a6b72, roughness: 0.92, flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    const e = new THREE.Euler();
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 40) {
      attempts++;
      const ang = rng.range(0, Math.PI * 2);
      const dist = Math.sqrt(rng.next()) * this.island.radius * 0.88;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      const soil = this.island.soilAt(x, z);
      if (soil !== Soil.ROCK && soil !== Soil.SAND) continue;
      if (soil === Soil.SAND && rng.next() > 0.35) continue;
      const y = this.island.heightAt(x, z);
      if (y < 0.2) continue;
      const scale = rng.range(0.35, 1.4);
      p.set(x, y + scale * 0.25, z);
      e.set(rng.range(0, 0.4), rng.range(0, Math.PI * 2), rng.range(0, 0.4));
      q.setFromEuler(e);
      s.set(scale * rng.range(0.7, 1.2), scale, scale * rng.range(0.7, 1.2));
      m.compose(p, q, s);
      mesh.setMatrixAt(placed++, m);
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  #scatterTufts(rng, count) {
    const geo = new THREE.ConeGeometry(0.35, 1.1, 5);
    const mat = new THREE.MeshStandardMaterial({ color: 0x6aad45, roughness: 0.85, flatShading: true });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    const m = new THREE.Matrix4();
    const p = new THREE.Vector3();
    const s = new THREE.Vector3();
    const q = new THREE.Quaternion();
    let placed = 0;
    let attempts = 0;
    while (placed < count && attempts < count * 50) {
      attempts++;
      const ang = rng.range(0, Math.PI * 2);
      const dist = Math.sqrt(rng.next()) * this.island.radius * 0.82;
      const x = Math.cos(ang) * dist;
      const z = Math.sin(ang) * dist;
      if (this.island.soilAt(x, z) !== Soil.GRASSLAND) continue;
      const y = this.island.heightAt(x, z);
      if (y < 0.25) continue;
      const scale = rng.range(0.4, 1.0);
      p.set(x, y + scale * 0.45, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, Math.PI * 2));
      s.set(scale * 0.7, scale, scale * 0.7);
      m.compose(p, q, s);
      mesh.setMatrixAt(placed++, m);
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }
}
