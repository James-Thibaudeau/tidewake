// A pass over the whole picture: one triangle that covers it, drawn with a shader. What the renderer's own passes
// (ink.js, taa.js, pipeline.js) are made of; the library's (bloom, tone, SMAA) bring their own.
import * as THREE from 'three';

const shape = new THREE.BufferGeometry();
shape.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
shape.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 2, 0, 0, 2]), 2));
const eye = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

/** The vertex shader: `vUv` is 0-1 across the picture. */
export const QUAD_VERT = /* glsl */ `
varying vec2 vUv;
void main() { vUv = uv; gl_Position = vec4(position.xy, 1.0, 1.0); }
`;

export class Quad {
  constructor(material) {
    Object.assign(material, { depthTest: false, depthWrite: false, toneMapped: false, blending: THREE.NoBlending });
    this.material = material;
    this.mesh = new THREE.Mesh(shape, material);
    this.mesh.frustumCulled = false;
    this.scene = new THREE.Scene();
    this.scene.add(this.mesh);
    this.eye = eye;
  }
  /** Draw into `target` (null: the screen). */
  draw(renderer, target) {
    renderer.setRenderTarget(target);
    renderer.render(this.scene, eye);
  }
  dispose() { this.material.dispose(); }
}
