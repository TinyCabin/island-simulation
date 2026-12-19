import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { Soil } from '../config.js';
import { SeededRandom } from '../utils/random.js';

const modelUrl = (file) => `${import.meta.env?.BASE_URL ?? '/'}models/${file}`;

/**
 * Lekkie dekoracje terenu (skały, kępki) — tylko wizual, bez wpływu na sim.
 */
export class DecorSystem {
  constructor(scene, island, seed) {
    this.scene = scene;
    this.island = island;
    this.seed = seed;
    this.group = new THREE.Group();
    this.rockGeo = new THREE.DodecahedronGeometry(1, 0);
    this.grassGeo = new THREE.ConeGeometry(0.35, 1.1, 5);
    this.loader = new GLTFLoader();
    scene.add(this.group);
    this.#rebuild(seed);
    this.loadModels();
  }

  async loadModels() {
    try {
      const [rock, grass] = await Promise.all([
        this.loader.loadAsync(modelUrl('kenney_rock.glb')),
        this.loader.loadAsync(modelUrl('kenney_grass.glb')),
      ]);
      this.rockGeo = this.#normalize(rock.scene);
      this.grassGeo = this.#normalize(grass.scene);
      this.#rebuild(this.seed);
    } catch (error) {
      console.warn('[DecorSystem] Kenney decor unavailable, using primitives.', error);
    }
  }

  rebuild(seed) {
    this.seed = seed;
    this.#rebuild(seed);
  }

  #rebuild(seed) {
    while (this.group.children.length) {
      const child = this.group.children[0];
      this.group.remove(child);
      if (child.isInstancedMesh) child.dispose();
    }
    const rng = new SeededRandom((seed ^ 0xdec02) >>> 0);
    this.#scatterRocks(rng, 120);
    this.#scatterTufts(rng, 220);
  }

  #normalize(root) {
    root.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(root);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const unit = 1 / Math.max(size.y, 1e-6);
    const xf = new THREE.Matrix4()
      .makeScale(unit, unit, unit)
      .multiply(new THREE.Matrix4().makeTranslation(-center.x, -box.min.y, -center.z));

    const geos = [];
    root.traverse((object) => {
      if (!object.isMesh) return;
      const g = object.geometry.clone();
      g.applyMatrix4(xf.clone().multiply(object.matrixWorld));
      geos.push(g);
    });
    if (geos.length === 0) return new THREE.DodecahedronGeometry(1, 0);
    if (geos.length === 1) return geos[0];
    return mergeGeometries(geos, false) ?? geos[0];
  }

  #scatterRocks(rng, count) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x6a6b72, roughness: 0.92, flatShading: true });
    const mesh = new THREE.InstancedMesh(this.rockGeo, mat, count);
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
      const scale = rng.range(0.45, 1.8);
      p.set(x, y, z);
      e.set(rng.range(0, 0.25), rng.range(0, Math.PI * 2), rng.range(0, 0.25));
      q.setFromEuler(e);
      s.set(scale * rng.range(0.8, 1.2), scale, scale * rng.range(0.8, 1.2));
      m.compose(p, q, s);
      mesh.setMatrixAt(placed++, m);
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }

  #scatterTufts(rng, count) {
    const mat = new THREE.MeshStandardMaterial({ color: 0x6aad45, roughness: 0.85, flatShading: true });
    const mesh = new THREE.InstancedMesh(this.grassGeo, mat, count);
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
      const scale = rng.range(0.55, 1.35);
      p.set(x, y, z);
      q.setFromAxisAngle(new THREE.Vector3(0, 1, 0), rng.range(0, Math.PI * 2));
      s.set(scale, scale, scale);
      m.compose(p, q, s);
      mesh.setMatrixAt(placed++, m);
    }
    mesh.count = placed;
    mesh.instanceMatrix.needsUpdate = true;
    this.group.add(mesh);
  }
}
