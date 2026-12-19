import * as THREE from 'three';
import { Sky } from 'three/addons/objects/Sky.js';

const DROP_COUNT = 7000;
const FLAKE_COUNT = 4500;
const RAIN_AREA = 220;
const RAIN_CEILING = 78;
const DAY_SECONDS = 96;
const RAIN_FLOOR = 1;
const BOLT_LIFETIME = 0.55;
const FLASH_PEAK = 6000;

const SKY_CLEAR = new THREE.Color(0x8ec5ee);
const SKY_ARID = new THREE.Color(0xc9b896);
const SKY_HUMID = new THREE.Color(0x6eafd9);
const SKY_COLD = new THREE.Color(0xb9c8d8);
const SKY_STORM = new THREE.Color(0x56606b);
const SKY_SNOW = new THREE.Color(0xb8c5d4);
const FLASH_SKY = new THREE.Color(0xffffff);
const clamp01 = (v) => Math.min(1, Math.max(0, v));

const lerp = (a, b, t) => a + (b - a) * t;
const randomIn = (min, max) => min + Math.random() * (max - min);

function flashEnvelope(age) {
  if (age < 0.07) return 1;
  if (age < 0.12) return 0.15;
  if (age < 0.2) return 0.85;
  return Math.exp(-(age - 0.2) * 9);
}

export class WeatherSystem {
  constructor(engine) {
    this.engine = engine;
    this.rainLevel = 0;
    this.bolts = [];
    this.flashAge = Infinity;
    this.baseSun = engine.sun.intensity;
    this.baseHemi = engine.hemi.intensity;
    this.skyColor = new THREE.Color();
    this.snowing = false;
    this.simTime = 0;
    this.sunDir = new THREE.Vector3();

    this.#createSky();
    this.#createRain();
    this.#createSnow();
    this.#createFlashLight();
  }

  update(delta, simDelta, weather, simTime = 0) {
    this.simTime = simTime;
    const precipOn = weather.raining || weather.precip > 0.25;
    const target = precipOn ? 1 : 0;
    this.rainLevel += (target - this.rainLevel) * Math.min(1, delta * 1.5);
    this.snowing = !!weather.isSnow && precipOn;

    this.#updateRain(simDelta, weather);
    this.#updateSnow(simDelta, weather);
    this.#updateLightning(delta);
    this.#updateAtmosphere(weather);
  }

  #createSky() {
    this.sky = new Sky();
    this.sky.scale.setScalar(6000);
    this.engine.scene.add(this.sky);
    const u = this.sky.material.uniforms;
    u.turbidity.value = 6;
    u.rayleigh.value = 1.4;
    u.mieCoefficient.value = 0.005;
    u.mieDirectionalG.value = 0.8;
  }

  strike(target) {
    this.flashAge = 0;
    this.flashLight.position.set(target.x, target.y + 14, target.z);
    this.#spawnBolt(new THREE.Vector3(target.x, target.y, target.z));
  }

  #createRain() {
    this.heads = new Float32Array(DROP_COUNT * 3);
    this.speeds = new Float32Array(DROP_COUNT);
    this.vertices = new Float32Array(DROP_COUNT * 6);

    for (let i = 0; i < DROP_COUNT; i++) {
      this.heads[i * 3] = randomIn(-RAIN_AREA / 2, RAIN_AREA / 2);
      this.heads[i * 3 + 1] = randomIn(RAIN_FLOOR, RAIN_CEILING);
      this.heads[i * 3 + 2] = randomIn(-RAIN_AREA / 2, RAIN_AREA / 2);
      this.speeds[i] = randomIn(30, 45);
    }

    const geometry = new THREE.BufferGeometry();
    this.rainAttribute = new THREE.BufferAttribute(this.vertices, 3);
    this.rainAttribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.rainAttribute);

    const material = new THREE.LineBasicMaterial({ color: 0x9fc4e6, transparent: true, opacity: 0.55 });
    this.rain = new THREE.LineSegments(geometry, material);
    this.rain.frustumCulled = false;
    this.rain.visible = false;
    this.engine.scene.add(this.rain);
  }

  #createSnow() {
    this.flakePos = new Float32Array(FLAKE_COUNT * 3);
    this.flakeSpeed = new Float32Array(FLAKE_COUNT);
    this.flakeDrift = new Float32Array(FLAKE_COUNT);

    for (let i = 0; i < FLAKE_COUNT; i++) {
      this.flakePos[i * 3] = randomIn(-RAIN_AREA / 2, RAIN_AREA / 2);
      this.flakePos[i * 3 + 1] = randomIn(RAIN_FLOOR, RAIN_CEILING);
      this.flakePos[i * 3 + 2] = randomIn(-RAIN_AREA / 2, RAIN_AREA / 2);
      this.flakeSpeed[i] = randomIn(4, 10);
      this.flakeDrift[i] = randomIn(-1.5, 1.5);
    }

    const geometry = new THREE.BufferGeometry();
    this.snowAttribute = new THREE.BufferAttribute(this.flakePos, 3);
    this.snowAttribute.setUsage(THREE.DynamicDrawUsage);
    geometry.setAttribute('position', this.snowAttribute);

    const material = new THREE.PointsMaterial({
      color: 0xf2f6fa,
      size: 0.55,
      transparent: true,
      opacity: 0.9,
      depthWrite: false,
      sizeAttenuation: true,
    });
    this.snow = new THREE.Points(geometry, material);
    this.snow.frustumCulled = false;
    this.snow.visible = false;
    this.engine.scene.add(this.snow);
  }

  #createFlashLight() {
    this.flashLight = new THREE.PointLight(0xbcd2ff, 0, 0, 2);
    this.engine.scene.add(this.flashLight);
  }

  #updateRain(simDelta, weather) {
    const showRain = this.rainLevel > 0.02 && !this.snowing;
    this.rain.visible = showRain;
    if (!showRain) return;

    const active = Math.floor(DROP_COUNT * this.rainLevel);
    this.rain.geometry.setDrawRange(0, active * 2);

    const angle = THREE.MathUtils.degToRad(weather.windAngle);
    const driftX = Math.cos(angle) * weather.windSpeed * 10;
    const driftZ = Math.sin(angle) * weather.windSpeed * 10;
    const half = RAIN_AREA / 2;

    for (let i = 0; i < active; i++) {
      const h = i * 3;
      let x = this.heads[h] + driftX * simDelta;
      let y = this.heads[h + 1] - this.speeds[i] * simDelta;
      let z = this.heads[h + 2] + driftZ * simDelta;

      if (y < RAIN_FLOOR) {
        y = RAIN_CEILING;
        x = randomIn(-half, half);
        z = randomIn(-half, half);
      }
      if (x > half) x -= RAIN_AREA;
      else if (x < -half) x += RAIN_AREA;
      if (z > half) z -= RAIN_AREA;
      else if (z < -half) z += RAIN_AREA;

      this.heads[h] = x;
      this.heads[h + 1] = y;
      this.heads[h + 2] = z;

      const v = i * 6;
      this.vertices[v] = x;
      this.vertices[v + 1] = y;
      this.vertices[v + 2] = z;
      this.vertices[v + 3] = x - driftX * 0.04;
      this.vertices[v + 4] = y + 1.4;
      this.vertices[v + 5] = z - driftZ * 0.04;
    }
    this.rainAttribute.needsUpdate = true;
  }

  #updateSnow(simDelta, weather) {
    const showSnow = this.rainLevel > 0.02 && this.snowing;
    this.snow.visible = showSnow;
    if (!showSnow) return;

    const active = Math.floor(FLAKE_COUNT * this.rainLevel);
    this.snow.geometry.setDrawRange(0, active);

    const angle = THREE.MathUtils.degToRad(weather.windAngle);
    const driftX = Math.cos(angle) * weather.windSpeed * 3;
    const driftZ = Math.sin(angle) * weather.windSpeed * 3;
    const half = RAIN_AREA / 2;

    for (let i = 0; i < active; i++) {
      const h = i * 3;
      let x = this.flakePos[h] + (driftX + this.flakeDrift[i]) * simDelta;
      let y = this.flakePos[h + 1] - this.flakeSpeed[i] * simDelta;
      let z = this.flakePos[h + 2] + driftZ * simDelta;

      if (y < RAIN_FLOOR) {
        y = RAIN_CEILING;
        x = randomIn(-half, half);
        z = randomIn(-half, half);
      }
      if (x > half) x -= RAIN_AREA;
      else if (x < -half) x += RAIN_AREA;
      if (z > half) z -= RAIN_AREA;
      else if (z < -half) z += RAIN_AREA;

      this.flakePos[h] = x;
      this.flakePos[h + 1] = y;
      this.flakePos[h + 2] = z;
    }
    this.snowAttribute.needsUpdate = true;
  }

  #updateAtmosphere(weather) {
    const { scene, sun, hemi } = this.engine;
    const flash = this.flashAge < 1 ? flashEnvelope(this.flashAge) : 0;
    const stormColor = this.snowing ? SKY_SNOW : SKY_STORM;

    const airM = weather?.airMoisture ?? 0.5;
    const temp = weather?.temperature ?? 15;
    const arid = clamp01((0.32 - airM) / 0.32);
    const humid = clamp01((airM - 0.55) / 0.35);
    const cold = clamp01((4 - temp) / 16);

    // Wizualny dzień/noc — bez wpływu na symulację klimatu
    const dayPhase = ((this.simTime / DAY_SECONDS) % 1 + 1) % 1;
    const elev = Math.cos(dayPhase * Math.PI * 2); // t=0 → południe
    const daylight = clamp01(elev * 0.7 + 0.38); // noc nadal czytelna
    const theta = (dayPhase * Math.PI * 2) - Math.PI * 0.15;
    this.sunDir.set(Math.cos(theta), Math.max(0.04, elev * 0.92 + 0.08), Math.sin(theta) * 0.55).normalize();
    sun.position.copy(this.sunDir).multiplyScalar(180);

    if (this.sky) {
      const u = this.sky.material.uniforms;
      u.sunPosition.value.copy(this.sunDir);
      u.turbidity.value = lerp(5 + arid * 4, 18, this.rainLevel) + cold * 2;
      u.rayleigh.value = lerp(1.5, 0.35, this.rainLevel + (1 - daylight) * 0.4);
    }

    this.skyColor.copy(SKY_CLEAR);
    this.skyColor.lerp(SKY_ARID, arid * 0.65);
    this.skyColor.lerp(SKY_HUMID, humid * 0.45 * (1 - arid));
    this.skyColor.lerp(SKY_COLD, cold * 0.55);
    this.skyColor.lerp(stormColor, this.rainLevel);
    this.skyColor.multiplyScalar(0.35 + 0.65 * daylight);
    this.skyColor.lerp(FLASH_SKY, flash * 0.35);

    // Sky shader fills the dome; fog/horizon still follow climate
    scene.background = null;
    if (scene.fog) {
      scene.fog.color.copy(this.skyColor);
      const fogNear = lerp(210, 100, this.rainLevel) * (0.85 + 0.15 * daylight);
      const fogFar = lerp(640, 300, this.rainLevel);
      scene.fog.near = fogNear;
      scene.fog.far = fogFar;
    }

    const aridDim = arid * 0.12;
    const daySun = this.baseSun * (0.18 + 0.82 * daylight);
    sun.intensity = lerp(daySun * (1 + arid * 0.15), daySun * (this.snowing ? 0.55 : 0.35), this.rainLevel) - aridDim;
    hemi.intensity = lerp(this.baseHemi * (0.35 + 0.65 * daylight), this.baseHemi * 0.55, this.rainLevel) + flash * 1.5;
  }

  #updateLightning(delta) {
    if (this.flashAge < 1) {
      this.flashAge += delta;
      this.flashLight.intensity = FLASH_PEAK * flashEnvelope(this.flashAge);
    } else {
      this.flashLight.intensity = 0;
    }

    for (let i = this.bolts.length - 1; i >= 0; i--) {
      const bolt = this.bolts[i];
      bolt.age += delta;
      if (bolt.age >= BOLT_LIFETIME) {
        this.#disposeBolt(bolt);
        this.bolts.splice(i, 1);
        continue;
      }
      const flicker = 0.75 + 0.25 * Math.sin(bolt.age * 90);
      const opacity = (1 - bolt.age / BOLT_LIFETIME) * flicker;
      bolt.materials.forEach((material) => {
        material.opacity = opacity;
      });
    }
  }

  #spawnBolt(target) {
    const start = new THREE.Vector3(target.x + randomIn(-8, 8), 82, target.z + randomIn(-8, 8));
    const mainPath = this.#jag(start, target, 6, 5);

    const group = new THREE.Group();
    const materials = [];
    const geometries = [];

    const addTube = (points, radius) => {
      const curve = new THREE.CatmullRomCurve3(points, false, 'catmullrom', 0.1);
      const geometry = new THREE.TubeGeometry(curve, points.length * 2, radius, 5, false);
      const material = new THREE.MeshBasicMaterial({
        color: 0xe8f1ff,
        transparent: true,
        opacity: 1,
        fog: false,
        depthWrite: false,
      });
      group.add(new THREE.Mesh(geometry, material));
      geometries.push(geometry);
      materials.push(material);
    };

    addTube(mainPath, 0.18);

    for (let b = 0; b < 2; b++) {
      const origin = mainPath[Math.floor(randomIn(4, mainPath.length - 6))];
      const end = origin.clone().add(new THREE.Vector3(randomIn(-12, 12), -randomIn(8, 16), randomIn(-12, 12)));
      addTube(this.#jag(origin.clone(), end, 3, 4), 0.08);
    }

    this.engine.scene.add(group);
    this.bolts.push({ group, materials, geometries, age: 0 });
  }

  #jag(from, to, offset, depth) {
    if (depth === 0) return [from, to];
    const mid = from.clone().lerp(to, 0.5);
    mid.x += (Math.random() - 0.5) * offset;
    mid.z += (Math.random() - 0.5) * offset;
    const left = this.#jag(from, mid, offset / 2, depth - 1);
    const right = this.#jag(mid, to, offset / 2, depth - 1);
    return left.concat(right.slice(1));
  }

  #disposeBolt(bolt) {
    this.engine.scene.remove(bolt.group);
    bolt.geometries.forEach((geometry) => geometry.dispose());
    bolt.materials.forEach((material) => material.dispose());
  }
}
