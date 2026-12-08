import Phaser from "phaser";

// The scene grade: a split tone and S-curve by the hour, then moonlight, which takes the green out of turf and leaves firelight alone: a multiply
// wash can darken a lawn but never turn it blue. Overcast greys the colour
// rather than tinting it, which on a warm palette only made mud.
const fragShader = `
precision mediump float;
uniform sampler2D uMainSampler;
uniform vec2 uResolution;
uniform float uNight;
uniform float uDull;
uniform vec3 uShadow;
uniform vec3 uLight;
uniform float uCurve;
uniform float uFloor;
uniform float uSnow;
uniform vec3 uWash;
uniform float uGradeOn;
uniform float uWarmth;
uniform float uShadowCool;
uniform float uVibrance;
uniform float uContrast;
uniform float uExposure;
uniform float uBlackPoint;
uniform float uFoliagePop;
uniform float uWarmPop;
uniform float uBloom;
uniform float uSharpen;
uniform float uSunHaze;
uniform float uVignette;
varying vec2 outTexCoord;

vec3 bloomTap(vec2 uv, float lo, float hi) {
  vec3 s = texture2D(uMainSampler, uv).rgb;
  float l = dot(s, vec3(0.299, 0.587, 0.114));
  return s * smoothstep(lo, hi, l);
}

void main() {
  vec4 c = texture2D(uMainSampler, outTexCoord);
  vec3 col = c.rgb;
  vec2 px = 1.0 / max(uResolution, vec2(1.0));
  if (uSharpen > 0.001) {
    vec3 n = texture2D(uMainSampler, outTexCoord + vec2(0.0, px.y)).rgb;
    vec3 s = texture2D(uMainSampler, outTexCoord - vec2(0.0, px.y)).rgb;
    vec3 e = texture2D(uMainSampler, outTexCoord + vec2(px.x, 0.0)).rgb;
    vec3 w = texture2D(uMainSampler, outTexCoord - vec2(px.x, 0.0)).rgb;
    vec3 detail = clamp(col * 4.0 - (n + s + e + w), vec3(-0.22), vec3(0.22));
    col = clamp(col + detail * (uSharpen * 0.42), 0.0, 1.0);
  }
  // Lying snow stays cool by day, as Haunted Chocolatier keeps it: divide
  // the hour's multiply wash back out, and where that leaves snow's own
  // blue-white, keep only a quarter of the wash and skip the warm lights.
  vec3 base = clamp(col / max(uWash, vec3(0.05)), 0.0, 1.0);
  float sat = max(base.r, max(base.g, base.b)) - min(base.r, min(base.g, base.b));
  float snow = uSnow * (1.0 - uNight)
    * smoothstep(0.66, 0.76, dot(base, vec3(0.299, 0.587, 0.114)))
    * (1.0 - smoothstep(0.1, 0.16, sat)) * step(base.r, base.b + 0.02);
  col = mix(col, base * mix(vec3(1.0), uWash, 0.25), snow);
  float luma = dot(col, vec3(0.299, 0.587, 0.114));
  // Split tone by brightness, then an S-curve: the darks deepen and cool, the
  // lights warm, and the picture gains depth without a blanket tint.
  col *= mix(vec3(1.0), uShadow, 1.0 - smoothstep(0.0, 0.5, luma));
  col *= mix(vec3(1.0), uLight, smoothstep(0.45, 1.0, luma) * (1.0 - snow));
  col = clamp(col, 0.0, 1.0);
  col = mix(col, col * col * (3.0 - 2.0 * col), uCurve);
  luma = dot(col, vec3(0.299, 0.587, 0.114));
  float green = smoothstep(0.0, 0.08, col.g - max(col.r, col.b));
  float warm = smoothstep(0.02, 0.18, col.r - col.b);
  float k = uNight * (0.3 + 0.5 * green) * (1.0 - warm);
  col = mix(col, luma * vec3(0.72, 0.9, 1.35), k);
  col = mix(col, vec3(luma), uDull * 0.4 * (1.0 - warm * 0.5)) * (1.0 - 0.08 * uDull);
  // Moonlight floor: the darks lift toward a dim blue-grey rather than black,
  // so ground and figures stay readable through the small hours.
  vec3 floorCol = vec3(0.07, 0.085, 0.13) * uNight * uFloor;
  col = floorCol + col * (1.0 - floorCol);
  if (uGradeOn > 0.5) {
    // Live Stardew-style palette grade: dark anchor, warm sunlit highlights,
    // cool plum-indigo shadows, selective foliage/brick richness, smart vibrance, and S-curve pop.
    float bp = uBlackPoint * (1.0 - uNight * 0.85);
    float w = uWarmth * (1.0 - uNight * 0.5);
    col = max(vec3(0.0), (col - bp) / max(0.5, 1.0 - bp));
    col = clamp(col * (1.0 + uExposure), 0.0, 1.0);
    float gl = dot(col, vec3(0.299, 0.587, 0.114));
    vec3 warmTint = vec3(1.0 + 0.16 * w, 1.0 + 0.05 * w, 1.0 - 0.15 * w);
    vec3 coolTint = vec3(1.0 - 0.06 * uShadowCool, 1.0 - 0.09 * uShadowCool, 1.0 + 0.12 * uShadowCool);
    col *= mix(vec3(1.0), warmTint, smoothstep(0.28, 0.90, gl) * (1.0 - snow));
    col *= mix(vec3(1.0), coolTint, 1.0 - smoothstep(0.0, 0.48, gl));
    col = clamp(col, 0.0, 1.0);
    if (abs(uFoliagePop) > 0.001) {
      float fMask = smoothstep(0.01, 0.14, col.g - max(col.r * 0.95, col.b)) * (1.0 - uNight * 0.6);
      float fl = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 lush = mix(vec3(fl), col * vec3(1.0 + 0.08 * uFoliagePop, 1.0 + 0.12 * uFoliagePop, 1.0 - 0.16 * uFoliagePop), 1.0 + 0.45 * uFoliagePop);
      col = mix(col, clamp(lush, 0.0, 1.0), fMask);
    }
    if (abs(uWarmPop) > 0.001) {
      float rMask = smoothstep(0.03, 0.18, col.r - max(col.g * 0.92, col.b)) * (1.0 - snow);
      float rl = dot(col, vec3(0.299, 0.587, 0.114));
      vec3 rich = mix(vec3(rl), col * vec3(1.0 + 0.10 * uWarmPop, 1.0 + 0.02 * uWarmPop, 1.0 - 0.12 * uWarmPop), 1.0 + 0.42 * uWarmPop);
      col = mix(col, clamp(rich, 0.0, 1.0), rMask);
    }
    float mx = max(col.r, max(col.g, col.b));
    float mn = min(col.r, min(col.g, col.b));
    float psat = mx - mn;
    float plum = dot(col, vec3(0.299, 0.587, 0.114));
    float vib = uVibrance * (1.0 - psat * 0.8) * smoothstep(0.03, 0.14, psat);
    col = mix(vec3(plum), col, 1.0 + vib);
    col = clamp(col, 0.0, 1.0);
    col = mix(col, col * col * (3.0 - 2.0 * col), uContrast);
  }
  if (uBloom > 0.001) {
    float lo = mix(0.66, 0.40, uNight);
    float hi = mix(0.96, 0.80, uNight);
    vec2 r1 = px * 2.5;
    vec2 r2 = px * 5.0;
    vec3 glow =
      bloomTap(outTexCoord + vec2(r1.x, 0.0), lo, hi) +
      bloomTap(outTexCoord - vec2(r1.x, 0.0), lo, hi) +
      bloomTap(outTexCoord + vec2(0.0, r1.y), lo, hi) +
      bloomTap(outTexCoord - vec2(0.0, r1.y), lo, hi) +
      0.65 * (
        bloomTap(outTexCoord + vec2(r2.x, r2.y), lo, hi) +
        bloomTap(outTexCoord + vec2(-r2.x, r2.y), lo, hi) +
        bloomTap(outTexCoord + vec2(r2.x, -r2.y), lo, hi) +
        bloomTap(outTexCoord - vec2(r2.x, r2.y), lo, hi)
      );
    glow /= 6.6;
    vec3 bloomTint = mix(vec3(1.06, 1.01, 0.90), vec3(1.12, 0.98, 0.80), uNight);
    col = clamp(col + glow * bloomTint * (uBloom * 0.55), 0.0, 1.0);
  }
  if (uSunHaze > 0.001) {
    // Framebuffer UV y=1 is top of screen; warm sunlit air above, cooler grounded foreground below.
    float topGrad = smoothstep(0.25, 1.0, outTexCoord.y) * (1.0 - uNight * 0.85) * (1.0 - uDull * 0.5);
    vec3 sunAir = vec3(1.0, 0.92, 0.76);
    col = mix(col, clamp(col * 0.92 + sunAir * 0.16, 0.0, 1.0), topGrad * uSunHaze * 0.45);
  }
  if (uVignette > 0.001) {
    vec2 v = outTexCoord - 0.5;
    float edge = smoothstep(0.18, 0.78, dot(v, v) * 2.1);
    vec3 vigCol = mix(vec3(1.0), vec3(0.74, 0.72, 0.84), edge * uVignette);
    col *= vigCol * (1.0 - edge * uVignette * 0.42);
  }
  gl_FragColor = vec4(clamp(col, 0.0, 1.0), c.a);
}
`;

export class NightGradePipeline extends Phaser.Renderer.WebGL.Pipelines
  .PostFXPipeline {
  night = 0;
  dull = 0;
  shadow = [1, 1, 1];
  light = [1, 1, 1];
  curve = 0;
  floor = 1;
  snow = 0;
  wash = [1, 1, 1];
  gradeOn = true;
  warmth = 0.44;
  shadowCool = 0.36;
  vibrance = 0.32;
  contrast = 0.18;
  exposure = 0.04;
  blackPoint = 0.04;
  foliagePop = 0;
  warmPop = 0;
  bloom = 0;
  sharpen = 0;
  sunHaze = 0;
  vignette = 0;

  constructor(game: Phaser.Game) {
    super({ game, name: "NightGrade", fragShader });
  }

  onPreRender() {
    this.set2f("uResolution", this.renderer.width, this.renderer.height);
    this.set1f("uNight", this.night);
    this.set1f("uDull", this.dull);
    this.set3f("uShadow", this.shadow[0], this.shadow[1], this.shadow[2]);
    this.set3f("uLight", this.light[0], this.light[1], this.light[2]);
    this.set1f("uCurve", this.curve);
    this.set1f("uFloor", this.floor);
    this.set1f("uSnow", this.snow);
    this.set3f("uWash", this.wash[0], this.wash[1], this.wash[2]);
    this.set1f("uGradeOn", this.gradeOn ? 1 : 0);
    this.set1f("uWarmth", this.warmth);
    this.set1f("uShadowCool", this.shadowCool);
    this.set1f("uVibrance", this.vibrance);
    this.set1f("uContrast", this.contrast);
    this.set1f("uExposure", this.exposure);
    this.set1f("uBlackPoint", this.blackPoint);
    this.set1f("uFoliagePop", this.foliagePop);
    this.set1f("uWarmPop", this.warmPop);
    this.set1f("uBloom", this.bloom);
    this.set1f("uSharpen", this.sharpen);
    this.set1f("uSunHaze", this.sunHaze);
    this.set1f("uVignette", this.vignette);
  }
}
