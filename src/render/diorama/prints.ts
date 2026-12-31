import * as THREE from "three";

const MOST = 260;
const VERT = `attribute vec4 mark; attribute vec3 shade; varying vec2 vAt; varying vec3 vShade; varying float vLeft; varying float vPaw; uniform float uNow;
  void main() { vAt = uv * 2.0 - 1.0; vShade = shade; vPaw = mark.z; float age = (uNow - mark.x) / mark.y; vLeft = age < 0.0 || age > 1.0 ? 0.0 : min(1.0, age * 40.0) * (1.0 - smoothstep(0.55, 1.0, age)); gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }`;
const FRAG = `varying vec2 vAt; varying vec3 vShade; varying float vLeft; varying float vPaw;
  float egg(vec2 p, vec2 at, vec2 r) { return length((p - at) / r); }
  void main() { if (vLeft < 0.01) discard; vec2 p = vAt;
    float d = vPaw > 0.5 ? min(egg(p, vec2(-0.3, 0.1), vec2(0.27, 0.5)), egg(p, vec2(0.3, 0.1), vec2(0.27, 0.5))) : min(egg(p, vec2(0.04, 0.34), vec2(0.5, 0.52)), egg(p, vec2(0.0, -0.52), vec2(0.38, 0.32)));
    float hole = 1.0 - smoothstep(0.78, 1.0, d), rim = smoothstep(0.86, 1.05, d) * (1.0 - smoothstep(1.05, 1.42, d));
    // Dark toward the light, where the edge throws its shadow in; bright on the lip beyond.
    vec3 c = mix(vec3(1.0), vShade * (0.86 + 0.2 * smoothstep(-0.5, 0.6, p.x - p.y)), hole) + rim * 0.13 * smoothstep(-0.6, 0.9, p.x - p.y);
    gl_FragColor = vec4(mix(vec3(1.0), c, vLeft), 1.0); }`;

/** Footprints: a ring of flat marks that multiply what they lie on, so they hold in any light. */
export class Prints {
  private mesh: THREE.InstancedMesh; private mark = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 4), 4); private shade = new THREE.InstancedBufferAttribute(new Float32Array(MOST * 3), 3); private next = 0;
  private mat = new THREE.ShaderMaterial({ vertexShader: VERT, fragmentShader: FRAG, uniforms: { uNow: { value: 0 } }, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, toneMapped: false });
  private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private up = new THREE.Vector3(0, 1, 0);
  constructor(private world: THREE.Scene) {
    const g = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2).rotateY(Math.PI);
    g.setAttribute("mark", this.mark); g.setAttribute("shade", this.shade);
    this.mark.array.fill(-1e4);
    this.mesh = new THREE.InstancedMesh(g, this.mat, MOST);
    this.mesh.frustumCulled = false;
    world.add(this.mesh);
  }
  /** `slope` is the ground's own tilt, or a print on a dune would cut into it. */
  put(at: THREE.Vector3, slope: THREE.Vector3, heading: number, now: number, life: number, shade: [number, number, number], size: number, paw: boolean) {
    const i = (this.next = (this.next + 1) % MOST);
    this.q.setFromUnitVectors(this.up, slope).multiply(new THREE.Quaternion().setFromAxisAngle(this.up, heading));
    this.mesh.setMatrixAt(i, this.m.compose(at, this.q, new THREE.Vector3(size * (paw ? 0.8 : 0.62), 1, size)));
    this.mark.setXYZW(i, now, life, +paw, 0); this.shade.setXYZ(i, ...shade);
    this.mesh.instanceMatrix.needsUpdate = this.mark.needsUpdate = this.shade.needsUpdate = true;
  }
  update(now: number, on: boolean) { this.mat.uniforms.uNow.value = now; this.mesh.visible = on; }
  clear() { this.mark.array.fill(-1e4); this.mark.needsUpdate = true; }
  dispose() { this.world.remove(this.mesh); this.mesh.geometry.dispose(); this.mesh.dispose(); this.mat.dispose(); }
}

const STANDING = 192;
/** The soft warm dark where someone meets the ground, so nobody seems to float. */
export class Smudges {
  private mesh: THREE.InstancedMesh; private m = new THREE.Matrix4(); private q = new THREE.Quaternion(); private up = new THREE.Vector3(0, 1, 0); private scale = new THREE.Vector3(); private n = 0;
  constructor(private world: THREE.Scene) {
    const mat = new THREE.ShaderMaterial({ vertexShader: "varying vec2 v; varying vec2 k; void main() { v = position.xz * 2.0; k = instanceColor.rg; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }", fragmentShader: "varying vec2 v; varying vec2 k; void main() { float r = mix(length(v), max(abs(v.x), abs(v.y)), k.y * 0.75); float d = 1.0 - smoothstep(k.y * 0.33, 1.0, r); gl_FragColor = vec4(mix(vec3(1.0), vec3(0.34, 0.2, 0.22), d * d * k.x), 1.0); }", transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.DstColorFactor, blendDst: THREE.ZeroFactor, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, toneMapped: false });
    this.mesh = new THREE.InstancedMesh(new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), mat, STANDING);
    this.mesh.setColorAt(0, new THREE.Color(1, 1, 1));
    this.mesh.frustumCulled = false;
    world.add(this.mesh);
  }
  begin() { this.n = 0; }
  put(at: THREE.Vector3, slope: THREE.Vector3, size: number, dark: number, depth?: number) {
    if (this.n >= STANDING) return;
    this.mesh.setMatrixAt(this.n, this.m.compose(at, this.q.setFromUnitVectors(this.up, slope), this.scale.set(size, 1, depth ?? size)));
    this.mesh.instanceColor!.setXY(this.n++, dark, depth ? 1 : 0);
  }
  end() { this.mesh.count = this.n; this.mesh.instanceMatrix.needsUpdate = this.mesh.instanceColor!.needsUpdate = true; }
  dispose() { this.world.remove(this.mesh); this.mesh.geometry.dispose(); (this.mesh.material as THREE.Material).dispose(); this.mesh.dispose(); }
}
