import test from 'node:test';
import assert from 'node:assert/strict';
import { LOOK_PRESETS, buildInkCelUniforms, steppedTime, INK_CEL_GLSL_FRAG, INK_CEL_WGSL_FRAG } from '../src/index.mjs';

test('LOOK_PRESETS and buildInkCelUniforms clamp celBands and inkWeight', () => {
  assert.equal(LOOK_PRESETS.comic.celBands, 3);
  assert.equal(LOOK_PRESETS.anime.halftoneStrength, 0);
  const custom = buildInkCelUniforms('comic', { celBands: 1, inkEdgeWeight: -5 });
  assert.equal(custom.celBands, 2);
  assert.equal(custom.inkEdgeWeight, 0);
});

test('steppedTime quantizes animation cleanly to 12fps and 8fps', () => {
  assert.equal(steppedTime(0.0, 12), 0);
  assert.ok(Math.abs(steppedTime(0.09, 12) - 1 / 12) < 1e-6);
  assert.ok(Math.abs(steppedTime(0.24, 8) - 1 / 8) < 1e-6);
  assert.equal(steppedTime(0.1234, 0), 0.1234);
});

test('GLSL and WGSL shader sources expose core stylized passes', () => {
  assert.ok(INK_CEL_GLSL_FRAG.includes('uHalftoneScale'));
  assert.ok(INK_CEL_WGSL_FRAG.includes('fn fs_main'));
});
