import * as THREE from "three";

/**
 * Sunlight for every lit material at once, so it is patched into three's own chunks and not into each shader: pools of
 * sun and cloud shade drifting over the land, flecks as through leaves, and shadows sharp at a foot and soft from a roof.
 * x and y are how far the clouds have drifted, z how strong the pools are, w the flecks.
 */
export const pools = { x: 0, y: 0, z: 0, w: 0 };
// A plain object, because three copies vectors for each material and shares anything else.
// Signed falloff. A window is negative, a local fire or lamp positive.
export const keyLight = { x: 0, y: 0, z: 0, w: 0 };
// Centre in x,z and the oriented half-width of each open window, in world units.
export const windows = new Float32Array(4 * 4);
export const reflection = { r: 1, g: 1, b: 1 };
for (const k of ["standard", "physical"] as const) Object.assign(THREE.ShaderLib[k].uniforms, {
  uPools: { value: pools }, uWindows: { value: windows }, uKeyLight: { value: keyLight }, uReflection: { value: reflection },
});

const swap = (chunk: "lights_pars_begin" | "lights_fragment_begin" | "lights_fragment_maps" | "shadowmap_pars_fragment", from: string | RegExp, to: string) => {
  const was = THREE.ShaderChunk[chunk], now = was.replace(from, to);
  if (now === was) throw Error(`three's ${chunk} has changed: the diorama's sunlight no longer fits it`);
  (THREE.ShaderChunk as Record<string, string>)[chunk] = now;
};
swap("lights_pars_begin", /^/, `
  #ifdef STANDARD
  uniform vec4 uPools, uKeyLight, uWindows[4];
  uniform vec3 uReflection;
  float poolHash(vec2 p) { p = fract(p * vec2(0.1031, 0.1030)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
  float poolNoise(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(poolHash(i), poolHash(i + vec2(1.0, 0.0)), f.x), mix(poolHash(i + vec2(0.0, 1.0)), poolHash(i + 1.0), f.x), f.y); }
  float daylight(vec3 at, vec3 way) {
    float sun = 0.0;
    for (int i = 0; i < 4; i++) {
      vec4 w = uWindows[i];
      float halfWidth = length(w.zw);
      if (halfWidth < 0.01) break;
      vec2 across = w.zw / halfWidth, inward = vec2(-across.y, across.x);
      float cosine = -dot(way.xz, inward);
      if (cosine < 0.12) continue;
      float d = dot(at.xz - w.xy, inward) / cosine;
      if (d < 0.0 || d > 8.0) continue;
      vec2 pane = vec2(dot(at.xz + way.xz * d - w.xy, across) / halfWidth, (at.y + way.y * d - 1.8) / 0.66);
      float e = 0.045 + d * 0.026, rim = max(abs(pane.x), abs(pane.y));
      vec2 lattice = abs(fract(pane * (halfWidth > 0.56 ? vec2(2.0, 3.0) : vec2(1.0))) - 0.5);
      float bars = smoothstep(0.41 - e, 0.49, max(lattice.x, lattice.y));
      sun = max(sun, (1.0 - smoothstep(0.88 - e, 1.0 + e, rim)) * (1.0 - 0.55 * bars));
    }
    return sun;
  }
  float sunPool(vec3 seen, vec3 toSun) {
    mat3 back = transpose(mat3(viewMatrix)); vec3 at = back * (-seen - viewMatrix[3].xyz), way = back * toSun;
    if (uKeyLight.w != 0.0) {
      vec3 v = at - uKeyLight.xyz;
      float falloff = 1.0 / (1.0 + dot(v, v) * abs(uKeyLight.w));
      if (uKeyLight.w < 0.0) return 0.14 + 0.56 * falloff + uPools.w * 2.4 * daylight(at, way);
      return 0.10 + 1.15 * falloff;
    }
    if (uPools.z <= 0.0) return 1.0;
    // Where this ray came through the clouds, not what lies under it, so light bends up a wall as it should.
    vec2 p = at.xz - way.xz / max(way.y, 0.3) * at.y, d = uPools.xy;
    float n = poolNoise(p * 0.115 + d) * 0.62 + poolNoise(p * 0.31 + d * 1.7 + 9.0) * 0.38, sun = smoothstep(0.34, 0.62, n);
    float leaves = poolNoise(p * 1.15 + vec2(sin(d.x * 9.0), cos(d.x * 7.0)) * 0.35) * 0.6 + poolNoise(p * 2.7 - vec2(sin(d.x * 13.0), d.y) * 0.4) * 0.4, under = (1.0 - smoothstep(0.3, 0.52, n));
    return mix(1.0, 0.36 + 0.76 * sun, uPools.z) * mix(1.0, 0.62 + 0.9 * smoothstep(0.44, 0.66, leaves), uPools.w * (0.25 + 0.75 * under));
  }
  #endif
`);
swap("lights_fragment_begin", "directionalLightShadow = directionalLightShadows[ i ];", `$&
		#ifdef STANDARD
		directLight.color *= sunPool( vViewPosition, directLight.direction );
		#endif`);
swap("lights_fragment_maps", /$/, `
  #if defined( STANDARD ) && defined( USE_SHADOWMAP ) && defined( USE_ENVMAP ) && defined( RE_IndirectSpecular )
    radiance *= uReflection;
  #endif
`);
swap("shadowmap_pars_fragment", /float radius = shadowRadius \* texelSize\.x;[\s\S]*?\) \* 0\.2;/, `
				float phi = interleavedGradientNoise( gl_FragCoord.xy ) * 6.28318530718, far = 0.0;
				// A caster well above what it shades throws a softer edge. 1.6 units up, of the 110 the sun's camera sees.
				for ( int k = 0; k < 4; k ++ ) far += 1.0 - texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( k, 4, phi ) * shadowRadius * 3.4 * texelSize.x, shadowCoord.z - 0.0145 ) );
				float radius = shadowRadius * mix( 0.75, 3.1, far * 0.25 ) * texelSize.x;
				shadow = 0.0;
				for ( int k = 0; k < 9; k ++ ) shadow += texture( shadowMap, vec3( shadowCoord.xy + vogelDiskSample( k, 9, phi ) * radius, shadowCoord.z ) );
				shadow /= 9.0;`);

/** What shiny things reflect outdoors: a dim sky, one broad warm window where the sun stands, and a thin cool one opposite. */
export function skylight(renderer: THREE.WebGLRenderer) {
  const s = new THREE.Scene(), dome = new THREE.SphereGeometry(20, 24, 16), p = dome.attributes.position, c = new Float32Array(p.count * 3), top = new THREE.Color("#5f7fa8"), rim = new THREE.Color("#8f8f7c"), low = new THREE.Color("#3a3222"), q = new THREE.Color();
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / 20; (y > 0 ? q.copy(rim).lerp(top, Math.min(1, y * 1.6)) : q.copy(rim).lerp(low, Math.min(1, -y * 5))).toArray(c, i * 3); }
  dome.setAttribute("color", new THREE.BufferAttribute(c, 3)); s.add(new THREE.Mesh(dome, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
  const pane = (w: number, h: number, x: number, y: number, z: number, hue: string, k: number) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(hue).multiplyScalar(k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  pane(9, 7, 9, 11, 0, "#fff0d2", 17); pane(14, 2.2, -13, 6, 0, "#b9d4ff", 5); pane(3, 3, 3, 15, 7, "#ffffff", 9);
  const pm = new THREE.PMREMGenerator(renderer), map = pm.fromScene(s, 0.03);
  pm.dispose(); s.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); (o.material as THREE.Material).dispose(); } });
  return map;
}
