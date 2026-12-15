import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { Quiz } from '@quiz-arena/shared';
import { Game } from '../src/domain/game.ts';

const quiz: Quiz = {
  id: 1,
  title: 'Test',
  questions: [
    { id: 1, text: 'Q1', choices: ['A', 'B'], answer: 1 },
    { id: 2, text: 'Q2', choices: ['A', 'B'], answer: 0 },
  ],
};

test('une partie complète : un point par bonne réponse', () => {
  const game = new Game('ABC234', quiz, 1);
  game.join('Alice');
  game.join('Bob');
  game.next(); // question 1
  game.answer('Alice', 1);
  game.answer('Bob', 0);
  game.next(); // réponse
  game.next(); // question 2
  game.answer('Bob', 0);
  game.next(); // réponse
  game.next(); // fin
  assert.equal(game.status, 'ended');
  assert.deepEqual(game.leaderboard(), [
    { nickname: 'Alice', score: 1 },
    { nickname: 'Bob', score: 1 },
  ]);
});

test('la question envoyée aux joueurs ne contient pas la réponse', () => {
  const game = new Game('ABC234', quiz, 1);
  game.next();
  assert.equal('answer' in game.publicQuestion(), false);
});

test('on ne répond qu’une fois par question', () => {
  const game = new Game('ABC234', quiz, 1);
  game.join('Alice');
  game.next();
  game.answer('Alice', 1);
  assert.throws(() => game.answer('Alice', 1), /déjà répondu/);
});
