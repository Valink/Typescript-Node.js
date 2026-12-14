import assert from 'node:assert/strict';
import { test } from 'node:test';
import { computeScore } from '../src/game/score.ts';

test('une mauvaise réponse rapporte 0', () => {
  assert.equal(computeScore(false, 0, 20_000), 0);
});

test('une réponse immédiate rapporte 1 000', () => {
  assert.equal(computeScore(true, 0, 20_000), 1000);
});

test('une réponse à la dernière seconde rapporte au moins 500', () => {
  assert.equal(computeScore(true, 20_000, 20_000), 500);
  assert.equal(computeScore(true, 25_000, 20_000), 500);
});

test('à mi-temps, 750 points', () => {
  assert.equal(computeScore(true, 10_000, 20_000), 750);
});
