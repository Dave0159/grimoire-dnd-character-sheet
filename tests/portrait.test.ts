import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PORTRAIT_MAX_CHARS,
  PORTRAIT_MAX_INPUT_BYTES,
  PORTRAIT_MIN_QUALITY,
  centeredCropOffset,
  clampCropOffset,
  computeCropMetrics,
  isAvatarDataUrl,
  portraitQualitySteps,
  validatePortraitFile,
  zoomCrop,
} from '../src/lib/portrait';
import { blankCharacter, normalizeCharacter } from '../src/lib/dnd';

test('portrait file validation accepts PNG, JPEG, and WebP up to 5 MB only', () => {
  assert.equal(validatePortraitFile({ type: 'image/png', size: 1024 }), null);
  assert.equal(validatePortraitFile({ type: 'image/jpeg', size: 1024 }), null);
  assert.equal(validatePortraitFile({ type: 'image/webp', size: PORTRAIT_MAX_INPUT_BYTES }), null);
  assert.match(validatePortraitFile({ type: 'image/gif', size: 1024 }) ?? '', /PNG, JPEG, or WebP/i);
  assert.match(validatePortraitFile({ type: 'image/svg+xml', size: 1024 }) ?? '', /PNG, JPEG, or WebP/i);
  assert.match(validatePortraitFile({ type: 'image/png', size: PORTRAIT_MAX_INPUT_BYTES + 1 }) ?? '', /larger than 5 MB/i);
  assert.match(validatePortraitFile({ type: 'image/png', size: 0 }) ?? '', /empty/i);
});

test('compression quality ladder starts at 0.72 and ends at 0.4 in 0.1 steps', () => {
  assert.deepEqual(portraitQualitySteps(), [0.72, 0.62, 0.52, 0.42, PORTRAIT_MIN_QUALITY]);
});

test('square crop metrics keep zoom 1 centered and fully covering the preview', () => {
  const square = computeCropMetrics(1000, 1000, 1, 0, 0, 300);
  assert.equal(square.displayWidth, 300);
  assert.equal(square.displayHeight, 300);
  assert.equal(square.offsetX, 0);
  assert.equal(square.offsetY, 0);
  assert.deepEqual(square.source, { x: 0, y: 0, size: 1000 });

  const centered = centeredCropOffset(480, 300, 300);
  assert.deepEqual(centered, { x: -90, y: 0 });
  const wide = computeCropMetrics(1600, 1000, 1, centered.x, centered.y, 300);
  assert.equal(wide.displayWidth, 480);
  assert.equal(wide.displayHeight, 300);
  assert.deepEqual(wide.source, { x: 300, y: 0, size: 1000 });
  assert.equal(wide.source.x + wide.source.size, 1300, 'the square is centered on the wide image');
});

test('boundary clamping never leaves an empty edge in the crop square', () => {
  assert.deepEqual(clampCropOffset(480, 300, 300, 50, 50), { x: 0, y: 0 });
  assert.deepEqual(clampCropOffset(480, 300, 300, -1000, -1000), { x: -180, y: 0 });
  assert.deepEqual(clampCropOffset(480, 300, 300, -100, 40), { x: -100, y: 0 });

  for (const [dx, dy] of [
    [5000, 5000],
    [-5000, -5000],
    [0, -9999],
    [-9999, 0],
  ]) {
    const metrics = computeCropMetrics(1600, 1000, 1, dx, dy, 300);
    assert.ok(metrics.offsetX <= 0 && metrics.offsetX >= 300 - metrics.displayWidth, `offsetX ${metrics.offsetX} stays in range`);
    assert.ok(metrics.offsetY <= 0 && metrics.offsetY >= 300 - metrics.displayHeight, `offsetY ${metrics.offsetY} stays in range`);
    assert.ok(metrics.source.x >= 0, 'source starts inside the image');
    assert.ok(metrics.source.y >= 0, 'source starts inside the image');
    assert.ok(metrics.source.x + metrics.source.size <= 1600.0001, 'source stays inside the image width');
    assert.ok(metrics.source.y + metrics.source.size <= 1000.0001, 'source stays inside the image height');
  }
});

test('zoom is limited to 1x through 3x and keeps the crop centre on the same image point', () => {
  const start = computeCropMetrics(1600, 1000, 1, -90, 0, 300);
  const zoomed = zoomCrop(1600, 1000, 1, 2, -90, 0, 300);
  assert.equal(zoomed.zoom, 2);
  const after = computeCropMetrics(1600, 1000, zoomed.zoom, zoomed.offsetX, zoomed.offsetY, 300);
  const centreBefore = { x: start.source.x + start.source.size / 2, y: start.source.y + start.source.size / 2 };
  const centreAfter = { x: after.source.x + after.source.size / 2, y: after.source.y + after.source.size / 2 };
  assert.ok(Math.abs(centreBefore.x - centreAfter.x) < 1e-6, 'horizontal centre stays fixed');
  assert.ok(Math.abs(centreBefore.y - centreAfter.y) < 1e-6, 'vertical centre stays fixed');
  assert.ok(after.source.x + after.source.size <= 1600.0001);
  assert.ok(after.source.y + after.source.size <= 1000.0001);

  assert.equal(computeCropMetrics(1600, 1000, 9, 0, 0, 300).zoom, 3);
  assert.equal(computeCropMetrics(1600, 1000, 0.2, 0, 0, 300).zoom, 1);
  assert.equal(zoomCrop(1600, 1000, 1, 99, -90, 0, 300).zoom, 3);
  assert.equal(zoomCrop(1600, 1000, 2, 0.1, -90, 0, 300).zoom, 1);
});

test('a stored avatar must be a small inline image data URL', () => {
  assert.equal(isAvatarDataUrl('data:image/webp;base64,AAAA'), true);
  assert.equal(isAvatarDataUrl('data:image/jpeg;base64,AAAA'), true);
  assert.equal(isAvatarDataUrl('https://example.com/portrait.png'), false);
  assert.equal(isAvatarDataUrl('data:text/plain;base64,AAAA'), false);
  assert.equal(isAvatarDataUrl(null), false);
  assert.equal(isAvatarDataUrl(`data:image/webp;base64,${'A'.repeat(PORTRAIT_MAX_CHARS)}`), false);
  assert.equal(isAvatarDataUrl(`data:image/webp;base64,${'A'.repeat(PORTRAIT_MAX_CHARS - 23)}`), true);

  assert.equal(blankCharacter().avatar_base64, null);
  assert.equal(normalizeCharacter({ name: 'Aria' }).avatar_base64, null);
  assert.equal(normalizeCharacter({ name: 'Aria', avatar_base64: 'data:image/webp;base64,AAAA' }).avatar_base64, 'data:image/webp;base64,AAAA');
  assert.equal(normalizeCharacter({ name: 'Aria', avatar_base64: 'https://example.com/a.png' }).avatar_base64, null);
  assert.equal(
    normalizeCharacter({ name: 'Aria', avatar_base64: `data:image/webp;base64,${'A'.repeat(PORTRAIT_MAX_CHARS)}` }).avatar_base64,
    null,
  );
});
