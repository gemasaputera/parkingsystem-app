import test from 'node:test';
import assert from 'node:assert/strict';

import { mapGuideRectToPhoto } from '../src/utils/scan-image.ts';

test('guideline maps 1:1 when preview and photo share an aspect ratio', () => {
  const crop = mapGuideRectToPhoto({
    guide: { x: 40, y: 300, width: 320, height: 140 },
    preview: { width: 400, height: 800 },
    photo: { width: 1000, height: 2000 },
  });
  assert.deepEqual(crop, { x: 100, y: 750, width: 800, height: 350 });
});

test('cover-fit accounts for side offsets when the photo is wider', () => {
  const crop = mapGuideRectToPhoto({
    guide: { x: 200, y: 300, width: 320, height: 140 },
    preview: { width: 400, height: 800 },
    photo: { width: 1000, height: 1000 },
  });
  // scale 0.8, x offset 200, y offset 0
  assert.deepEqual(crop, { x: 500, y: 375, width: 400, height: 175 });
});

test('result is clamped to photo bounds and invalid rects return null', () => {
  const crop = mapGuideRectToPhoto({
    guide: { x: -50, y: -50, width: 600, height: 900 },
    preview: { width: 400, height: 800 },
    photo: { width: 1000, height: 2000 },
  });
  assert.deepEqual(crop, { x: 0, y: 0, width: 1000, height: 2000 });

  assert.equal(
    mapGuideRectToPhoto({
      guide: { x: 0, y: 0, width: 4, height: 4 },
      preview: { width: 400, height: 800 },
      photo: { width: 1000, height: 2000 },
    }),
    null,
  );
});
