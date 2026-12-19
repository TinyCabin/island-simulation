import * as THREE from 'three';

/** Proceduralna tekstura liścia (canvas) — bez zewnętrznego assetu. */
export function createLeafTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  ctx.clearRect(0, 0, size, size);
  ctx.translate(size * 0.5, size * 0.55);
  ctx.scale(1.05, 1.15);

  // Blaszka
  ctx.beginPath();
  ctx.moveTo(0, -48);
  ctx.bezierCurveTo(28, -36, 36, -8, 22, 20);
  ctx.bezierCurveTo(12, 38, 4, 46, 0, 48);
  ctx.bezierCurveTo(-4, 46, -12, 38, -22, 20);
  ctx.bezierCurveTo(-36, -8, -28, -36, 0, -48);
  ctx.closePath();

  const grad = ctx.createLinearGradient(0, -48, 0, 48);
  grad.addColorStop(0, '#7bc24a');
  grad.addColorStop(0.45, '#4f9a32');
  grad.addColorStop(1, '#2f6b22');
  ctx.fillStyle = grad;
  ctx.fill();

  // Nerw główny
  ctx.strokeStyle = 'rgba(40, 80, 25, 0.55)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(0, -42);
  ctx.quadraticCurveTo(2, 0, 0, 44);
  ctx.stroke();

  // Nerwy boczne
  ctx.lineWidth = 1.1;
  for (const side of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const t = -28 + i * 16;
      ctx.beginPath();
      ctx.moveTo(0, t);
      ctx.quadraticCurveTo(side * 10, t + 6, side * 18, t + 14);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}
