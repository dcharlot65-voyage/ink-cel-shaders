/**
 * Stylized Ink & Cel Pipeline Controller + GLSL/WGSL Fragment Shaders
 */

export const LOOK_PRESETS = Object.freeze({
  comic: {
    mode: 'comic',
    inkEdgeWeight: 1.35,
    halftoneScale: 9.0,
    halftoneStrength: 0.42,
    celBands: 3,
    printOffsetPx: 1.5,
    rimIntensity: 0.65,
  },
  anime: {
    mode: 'anime',
    inkEdgeWeight: 1.05,
    halftoneScale: 0.0,
    halftoneStrength: 0.0,
    celBands: 4,
    printOffsetPx: 0.0,
    rimIntensity: 0.9,
  },
  stylized: {
    mode: 'stylized',
    inkEdgeWeight: 0.45,
    halftoneScale: 0.0,
    halftoneStrength: 0.0,
    celBands: 6,
    printOffsetPx: 0.0,
    rimIntensity: 0.45,
  },
});

export function buildInkCelUniforms(lookMode = 'comic', overrides = {}) {
  const base = LOOK_PRESETS[lookMode] ?? LOOK_PRESETS.comic;
  return {
    ...base,
    ...overrides,
    celBands: Math.max(2, Math.round(overrides.celBands ?? base.celBands)),
    inkEdgeWeight: Math.max(0, Number(overrides.inkEdgeWeight ?? base.inkEdgeWeight)),
  };
}

/**
 * Quantize continuous simulation time onto 12fps ("twos") or 8fps ("threes")
 * animation steps while leaving camera & physics smooth at 60Hz+.
 */
export function steppedTime(continuousSeconds, targetFps = 12) {
  if (!Number.isFinite(continuousSeconds)) return 0;
  if (!Number.isFinite(targetFps) || targetFps <= 0) return continuousSeconds;
  return Math.floor(continuousSeconds * targetFps) / targetFps;
}

export const INK_CEL_GLSL_FRAG = `
precision highp float;
uniform sampler2D uColorTex;
uniform vec2 uTexelSize;
uniform float uInkWeight;
uniform float uHalftoneScale;
uniform float uHalftoneStrength;
uniform float uCelBands;
uniform float uPrintOffsetPx;

varying vec2 vUv;

float luma(vec3 c) {
  return dot(c, vec3(0.299, 0.587, 0.114));
}

void main() {
  vec2 offset = vec2(uPrintOffsetPx * uTexelSize.x, 0.0);
  float r = texture2D(uColorTex, vUv + offset).r;
  float g = texture2D(uColorTex, vUv).g;
  float b = texture2D(uColorTex, vUv - offset).b;
  vec3 base = vec3(r, g, b);

  // Quantize tonal bands for crisp graphic cel stepping
  float bands = max(2.0, uCelBands);
  vec3 cel = floor(base * bands + 0.35) / bands;

  // 3x3 Sobel luminance edge operator
  float tl = luma(texture2D(uColorTex, vUv + uTexelSize * vec2(-1.0,  1.0)).rgb);
  float tc = luma(texture2D(uColorTex, vUv + uTexelSize * vec2( 0.0,  1.0)).rgb);
  float tr = luma(texture2D(uColorTex, vUv + uTexelSize * vec2( 1.0,  1.0)).rgb);
  float ml = luma(texture2D(uColorTex, vUv + uTexelSize * vec2(-1.0,  0.0)).rgb);
  float mr = luma(texture2D(uColorTex, vUv + uTexelSize * vec2( 1.0,  0.0)).rgb);
  float bl = luma(texture2D(uColorTex, vUv + uTexelSize * vec2(-1.0, -1.0)).rgb);
  float bc = luma(texture2D(uColorTex, vUv + uTexelSize * vec2( 0.0, -1.0)).rgb);
  float br = luma(texture2D(uColorTex, vUv + uTexelSize * vec2( 1.0, -1.0)).rgb);

  float gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  float gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  float edge = clamp(length(vec2(gx, gy)) * uInkWeight, 0.0, 1.0);

  // Rotated comic halftone dot screen in shadows
  float lum = luma(base);
  float ang = 0.5235987;
  vec2 p = (gl_FragCoord.xy / max(1.0, uHalftoneScale)) * mat2(cos(ang), -sin(ang), sin(ang), cos(ang));
  float dotPattern = smoothstep(0.35, 0.65, sin(p.x * 6.28318) * sin(p.y * 6.28318) * 0.5 + 0.5);
  float shadowMask = (1.0 - smoothstep(0.18, 0.52, lum)) * uHalftoneStrength;
  vec3 shaded = mix(cel, cel * mix(0.62, 1.0, dotPattern), shadowMask);

  vec3 inkColor = vec3(0.05, 0.05, 0.08);
  gl_FragColor = vec4(mix(shaded, inkColor, smoothstep(0.28, 0.58, edge)), 1.0);
}
`;

export const INK_CEL_WGSL_FRAG = `
struct InkCelUniforms {
  texel_size: vec2<f32>,
  ink_weight: f32,
  cel_bands: f32,
  halftone_scale: f32,
  halftone_strength: f32,
};

@group(0) @binding(0) var color_tex: texture_2d<f32>;
@group(0) @binding(1) var color_sampler: sampler;
@group(0) @binding(2) var<uniform> u: InkCelUniforms;

fn luma(c: vec3<f32>) -> f32 {
  return dot(c, vec3<f32>(0.299, 0.587, 0.114));
}

@fragment
fn fs_main(@location(0) uv: vec2<f32>, @builtin(position) frag_coord: vec4<f32>) -> @location(0) vec4<f32> {
  let base = textureSample(color_tex, color_sampler, uv).rgb;
  let bands = max(2.0, u.cel_bands);
  let cel = floor(base * bands + 0.35) / bands;

  let tl = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>(-1.0,  1.0)).rgb);
  let tr = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>( 1.0,  1.0)).rgb);
  let ml = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>(-1.0,  0.0)).rgb);
  let mr = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>( 1.0,  0.0)).rgb);
  let bl = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>(-1.0, -1.0)).rgb);
  let br = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>( 1.0, -1.0)).rgb);
  let tc = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>( 0.0,  1.0)).rgb);
  let bc = luma(textureSample(color_tex, color_sampler, uv + u.texel_size * vec2<f32>( 0.0, -1.0)).rgb);

  let gx = -tl - 2.0 * ml - bl + tr + 2.0 * mr + br;
  let gy = -tl - 2.0 * tc - tr + bl + 2.0 * bc + br;
  let edge = clamp(length(vec2<f32>(gx, gy)) * u.ink_weight, 0.0, 1.0);

  let ink = vec3<f32>(0.05, 0.05, 0.08);
  return vec4<f32>(mix(cel, ink, smoothstep(0.28, 0.58, edge)), 1.0);
}
`;
