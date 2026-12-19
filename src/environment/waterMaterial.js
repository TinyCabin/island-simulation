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
  mat.userData.baseColor = new THREE.Color(color);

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
  sin(transformed.x * 0.1 + uTime * 1.15) * 0.14
  + cos(transformed.z * 0.09 + uTime * 0.9) * 0.1
  + sin((transformed.x + transformed.z) * 0.05 + uTime * 0.55) * 0.06
);`,
    );
  };
  mat.customProgramCacheKey = () => `water-wave-${wave}`;
  return mat;
}

export function tickWaterMaterial(mat, time, storm = 0) {
  if (mat?.userData?.uTime) mat.userData.uTime.value = time;
  if (mat?.userData?.baseColor) {
    mat.color.copy(mat.userData.baseColor).lerp(new THREE.Color(0x1a3a4a), Math.min(1, storm) * 0.45);
  }
}
