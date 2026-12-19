import * as THREE from 'three';
import { Stage } from '../config.js';
import { F, STRIDE } from '../simulation/PlantStore.js';
import { createLeafTexture } from './leafTexture.js';

const CAPACITY = 1400;

/**
 * Spadające liście jako billboardy z teksturą (nie punkty).
 */
export class LeafFallSystem {
  constructor(scene) {
    this.scene = scene;
    this.count = 0;
    this.life = new Float32Array(CAPACITY);
    this.maxLife = new Float32Array(CAPACITY);
    this.spin = new Float32Array(CAPACITY);
    this.baseScale = new Float32Array(CAPACITY);
    this.spinAxis = new Float32Array(CAPACITY * 3);
    this.vel = new Float32Array(CAPACITY * 3);
    this.spawnAcc = 0;
    this.tmpColor = new THREE.Color();
    this.autumn = new THREE.Color();
    this.dummy = new THREE.Object3D();
    this.axis = new THREE.Vector3();

    const geo = new THREE.PlaneGeometry(0.45, 0.55);
    const mat = new THREE.MeshStandardMaterial({
      map: createLeafTexture(),
      transparent: true,
      alphaTest: 0.35,
      side: THREE.DoubleSide,
      roughness: 0.85,
      metalness: 0,
      depthWrite: false,
    });

    this.mesh = new THREE.InstancedMesh(geo, mat, CAPACITY);
    this.mesh.count = 0;
    this.mesh.frustumCulled = false;
    this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage);
    scene.add(this.mesh);
  }

  update(dt, store, speciesList, weather) {
    this.#spawnFromStore(dt, store, speciesList, weather);
    this.#integrate(dt, weather);
    this.mesh.count = this.count;
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
  }

  #spawnFromStore(dt, store, speciesList, weather) {
    this.spawnAcc += dt;
    if (this.spawnAcc < 0.1) return;
    const step = this.spawnAcc;
    this.spawnAcc = 0;

    const wind = weather.windSpeed ?? 0.4;
    const angle = THREE.MathUtils.degToRad(weather.windAngle ?? 40);
    const data = store.data;

    for (let i = 0; i < store.count; i++) {
      const b = i * STRIDE;
      const stage = data[b + F.STAGE];
      if (stage !== Stage.ADULT && stage !== Stage.SAPLING) continue;
      const cfg = speciesList[data[b + F.SPECIES]];
      if (!cfg || cfg.leaf.strategy === 'none' || cfg.leaf.strategy === 'evergreen') continue;

      const leaf = data[b + F.LEAF];
      const hue = data[b + F.HUE];
      const dropPressure = (1 - leaf) * 1.5 + hue * 1.0 + Math.max(0, wind - 0.5) * 0.9;
      if (dropPressure < 0.22) continue;
      const n = Math.min(5, Math.floor(dropPressure * step * 3.4));
      if (n <= 0) continue;

      const x = data[b + F.X];
      const y = data[b + F.Y] + data[b + F.SCALE] * cfg.height * (0.5 + 0.4 * leaf);
      const z = data[b + F.Z];
      this.autumn.set(cfg.colors.autumn);
      this.tmpColor.set(cfg.colors.crown).lerp(this.autumn, Math.max(hue, 0.4));

      for (let k = 0; k < n; k++) this.#spawnOne(x, y, z, angle, wind, this.tmpColor);
    }
  }

  #spawnOne(x, y, z, windAngle, windSpeed, color) {
    const i = this.count < CAPACITY ? this.count++ : (Math.random() * CAPACITY) | 0;
    const o = i * 3;

    this.dummy.position.set(
      x + (Math.random() - 0.5) * 1.4,
      y + (Math.random() - 0.5) * 0.9,
      z + (Math.random() - 0.5) * 1.4,
    );
    this.dummy.rotation.set(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
    this.baseScale[i] = 0.7 + Math.random() * 0.6;
    this.dummy.scale.setScalar(this.baseScale[i]);
    this.dummy.updateMatrix();
    this.mesh.setMatrixAt(i, this.dummy.matrix);
    this.mesh.setColorAt(i, color);

    this.vel[o] = Math.cos(windAngle) * (0.5 + windSpeed * 0.8) * (0.5 + Math.random() * 0.7);
    this.vel[o + 1] = -0.25 - Math.random() * 0.55;
    this.vel[o + 2] = Math.sin(windAngle) * (0.5 + windSpeed * 0.8) * (0.5 + Math.random() * 0.7);
    this.life[i] = 0;
    this.maxLife[i] = 3.2 + Math.random() * 2.8;
    this.spin[i] = 1.5 + Math.random() * 3.5;
    this.spinAxis[o] = Math.random() - 0.5;
    this.spinAxis[o + 1] = Math.random() - 0.5;
    this.spinAxis[o + 2] = Math.random() - 0.5;
    const len = Math.hypot(this.spinAxis[o], this.spinAxis[o + 1], this.spinAxis[o + 2]) || 1;
    this.spinAxis[o] /= len;
    this.spinAxis[o + 1] /= len;
    this.spinAxis[o + 2] /= len;
  }

  #integrate(dt, weather) {
    const windAngle = THREE.MathUtils.degToRad(weather.windAngle ?? 40);
    const windPush = (weather.windSpeed ?? 0.4) * 0.4;
    const mat = new THREE.Matrix4();
    const pos = new THREE.Vector3();
    const quat = new THREE.Quaternion();
    const scl = new THREE.Vector3();
    const deltaQ = new THREE.Quaternion();

    let w = 0;
    for (let i = 0; i < this.count; i++) {
      this.life[i] += dt;
      this.mesh.getMatrixAt(i, mat);
      mat.decompose(pos, quat, scl);

      if (this.life[i] >= this.maxLife[i] || pos.y < -0.4) continue;

      const o = i * 3;
      this.vel[o] += Math.cos(windAngle) * windPush * dt;
      this.vel[o + 2] += Math.sin(windAngle) * windPush * dt;
      this.vel[o + 1] -= 1.35 * dt;
      // Trzepotanie
      this.vel[o] += Math.sin(this.life[i] * 7 + this.spin[i]) * 0.55 * dt;
      this.vel[o + 2] += Math.cos(this.life[i] * 5.5 + this.spin[i]) * 0.55 * dt;
      // Opór — wolniejsze opadanie przy trzepocie
      this.vel[o + 1] *= 1 - 0.15 * dt;

      pos.x += this.vel[o] * dt;
      pos.y += this.vel[o + 1] * dt;
      pos.z += this.vel[o + 2] * dt;

      this.axis.set(this.spinAxis[o], this.spinAxis[o + 1], this.spinAxis[o + 2]);
      deltaQ.setFromAxisAngle(this.axis, this.spin[i] * dt);
      quat.premultiply(deltaQ);

      const fade = 1 - Math.max(0, (this.life[i] / this.maxLife[i]) - 0.72) / 0.28;
      this.dummy.position.copy(pos);
      this.dummy.quaternion.copy(quat);
      this.dummy.scale.setScalar(this.baseScale[i] * Math.max(0.15, fade));
      this.dummy.updateMatrix();

      // Kompaktuj żywe
      this.mesh.setMatrixAt(w, this.dummy.matrix);
      this.mesh.getColorAt(i, this.tmpColor);
      this.mesh.setColorAt(w, this.tmpColor);
      if (w !== i) {
        this.vel[w * 3] = this.vel[o];
        this.vel[w * 3 + 1] = this.vel[o + 1];
        this.vel[w * 3 + 2] = this.vel[o + 2];
        this.life[w] = this.life[i];
        this.maxLife[w] = this.maxLife[i];
        this.spin[w] = this.spin[i];
        this.baseScale[w] = this.baseScale[i];
        this.spinAxis[w * 3] = this.spinAxis[o];
        this.spinAxis[w * 3 + 1] = this.spinAxis[o + 1];
        this.spinAxis[w * 3 + 2] = this.spinAxis[o + 2];
      }
      w++;
    }
    this.count = w;
  }
}
