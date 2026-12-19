import * as THREE from 'three';

/** Wspólny odcień wody (ocean + jeziora). */
export const WATER_COLOR = 0x2a78a8;

/**
 * MeshStandardMaterial z lekką falą (vertex) — bez osobnego fizycznego silnika fal.
 */
export function createWaterMaterial({
  color = WATER_COLOR,
  opacity = 0.82,
  roughness = 0.2,
  metalness = 0.1,
  wave = 1,
} = {}) {
  const mat = new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    transparent: opacity < 0.99,
    opacity,
    depthWrite: true,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  mat.userData.uTime = { value: 0 };
  mat.userData.uWave = { value: wave };

  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = mat.userData.uTime;
    shader.uniforms.uWave = mat.userData.uWave;
    shader.vertexShader = shader.vertexShader.replace(
      '#include <common>',
      `#include <common>
uniform float uTime;
uniform float uWave;`,
    );
    shader.vertexShader = shader.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
transformed.y += uWave * (
  sin(transformed.x * 0.12 + uTime * 1.1) * 0.11
  + cos(transformed.z * 0.1 + uTime * 0.85) * 0.08
);`,
    );
  };
  mat.customProgramCacheKey = () => `water-wave-${wave}`;
  return mat;
}

export function tickWaterMaterial(mat, time) {
  if (mat?.userData?.uTime) mat.userData.uTime.value = time;
}
