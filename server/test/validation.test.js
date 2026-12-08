import { test } from 'node:test';
import assert from 'node:assert/strict';
import { validateConfiguration } from '../src/validation.js';

const product = { min_dimension_mm: 300, max_dimension_mm: 3000 };

test('accepts valid dimensions and converts strings to numbers', () => {
  const { value, errors } = validateConfiguration(
    { length: '1800', width: 800, height: 850, textureId: 2 },
    product
  );
  assert.equal(errors, undefined);
  assert.deepEqual(value, { length: 1800, width: 800, height: 850, textureId: 2 });
});

test('rejects missing, decimal and out-of-range values', () => {
  const { errors } = validateConfiguration(
    { length: '', width: 80.5, height: 5000, textureId: 1 },
    product
  );
  assert.match(errors.length, /required/);
  assert.match(errors.width, /whole number/);
  assert.match(errors.height, /between 300 and 3000/);
});

test('rejects a missing texture', () => {
  const { errors } = validateConfiguration({ length: 1000, width: 1000, height: 1000 }, product);
  assert.ok(errors.textureId);
});
