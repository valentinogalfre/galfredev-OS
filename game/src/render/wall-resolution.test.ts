import { it } from 'node:test';
import assert from 'node:assert/strict';
import { wallPixels } from '../wall-resolution.ts';
it('mantiene el raster nativo en HD y Full HD sin invertir memoria en 4K en el proyector', () => {
  assert.equal(wallPixels(1280,720,1,true),1280);
  assert.equal(wallPixels(1920,1080,1,false),1920);
  assert.equal(wallPixels(960,540,2,false),1920);
  assert.equal(wallPixels(1920,1080,2,true),1280);
  assert.equal(wallPixels(3840,2160,2,false),1920);
});
