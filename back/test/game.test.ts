import assert from 'node:assert/strict';
import { beforeEach, describe, test } from 'node:test';
import type { Quiz, ServerMessage } from '@quiz-arene/shared';
import type { GameRecord } from '../src/db/mongo.ts';
import { type Clock, type Connection, Game, GameError } from '../src/game/game.ts';

/** Horloge manuelle : le test fait avancer le temps lui-même. */
class FakeClock implements Clock {
  time = 0;
  private timers: { at: number; callback: () => void; cancelled: boolean }[] = [];
  now() {
    return this.time;
  }
  schedule(callback: () => void, delayMs: number) {
    const timer = { at: this.time + delayMs, callback, cancelled: false };
    this.timers.push(timer);
    return () => {
      timer.cancelled = true;
    };
  }
  advance(ms: number) {
    this.time += ms;
    for (const timer of this.timers) {
      if (!timer.cancelled && timer.at <= this.time) {
        timer.cancelled = true;
        timer.callback();
      }
    }
  }
}

/** Connexion qui garde les messages reçus. */
class Inbox implements Connection {
  messages: ServerMessage[] = [];
  send(message: ServerMessage) {
    this.messages.push(message);
  }
  last<T extends ServerMessage['type']>(type: T): Extract<ServerMessage, { type: T }> | undefined {
    return this.messages.findLast((m): m is Extract<ServerMessage, { type: T }> => m.type === type);
  }
}

const quiz: Quiz = {
  id: 1,
  title: 'Test',
  description: '',
  updatedAt: '2026-01-01T00:00:00.000Z',
  questions: [
    {
      id: 10,
      position: 1,
      text: 'Q1',
      timeLimitS: 20,
      choices: [
        { id: 100, label: 'A', isCorrect: false },
        { id: 101, label: 'B', isCorrect: true },
      ],
    },
    {
      id: 11,
      position: 2,
      text: 'Q2',
      timeLimitS: 10,
      choices: [
        { id: 110, label: 'A', isCorrect: true },
        { id: 111, label: 'B', isCorrect: false },
      ],
    },
  ],
};

describe('Game', () => {
  let clock: FakeClock;
  let ended: GameRecord | null;
  let game: Game;
  let host: Inbox;
  let alice: Inbox;
  let bob: Inbox;

  beforeEach(() => {
    clock = new FakeClock();
    ended = null;
    game = new Game({ code: 'ABC234', quiz, hostId: 1, clock, onEnd: (record) => (ended = record) });
    host = new Inbox();
    alice = new Inbox();
    bob = new Inbox();
    game.attachHost(host);
    game.join('Alice', alice);
    game.join('Bob', bob);
  });

  test("l'animateur voit les joueurs arriver", () => {
    assert.deepEqual(
      host.messages.filter((m) => m.type === 'player-joined').map((m) => m.nickname),
      ['Alice', 'Bob'],
    );
  });

  test('refuse un pseudo déjà pris, sans tenir compte de la casse', () => {
    assert.throws(() => game.join('alice', new Inbox()), GameError);
  });

  test('la question envoyée aux joueurs ne contient pas la bonne réponse', () => {
    game.next();
    const message = alice.last('question');
    assert.ok(message);
    assert.equal(JSON.stringify(message).includes('isCorrect'), false);
    assert.equal(message.remainingMs, 20_000);
  });

  test('le score dépend de la vitesse et la question se clôt quand tout le monde a répondu', () => {
    game.next();
    clock.advance(10_000);
    game.answer('Alice', 10, 101); // juste, à mi-temps : 750
    assert.equal(host.last('answer-count')?.count, 1);
    game.answer('Bob', 10, 100); // faux : 0
    assert.equal(game.status, 'reveal');
    const reveal = alice.last('question-end');
    assert.equal(reveal?.correctChoiceId, 101);
    assert.deepEqual(reveal?.you, { points: 750, score: 750, rank: 1 });
    assert.deepEqual(bob.last('question-end')?.you, { points: 0, score: 0, rank: 2 });
  });

  test('refuse une deuxième réponse', () => {
    game.next();
    game.answer('Alice', 10, 101);
    assert.throws(() => game.answer('Alice', 10, 100), /déjà répondu/);
  });

  test('la question se clôt à la fin du temps', () => {
    game.next();
    clock.advance(20_000);
    assert.equal(game.status, 'reveal');
    assert.throws(() => game.answer('Alice', 10, 101), /terminée/);
  });

  test('un joueur déconnecté ne bloque pas la question', () => {
    game.next();
    game.leave('Bob');
    game.answer('Alice', 10, 101);
    assert.equal(game.status, 'reveal');
  });

  test('on ne rejoint pas une partie commencée', () => {
    game.next();
    assert.throws(() => game.join('Charlie', new Inbox()), /déjà commencé/);
  });

  test('fin de partie : podium envoyé et partie transmise pour enregistrement', () => {
    game.next();
    game.answer('Alice', 10, 101);
    game.answer('Bob', 10, 101);
    game.next(); // question 2
    clock.advance(10_000); // personne ne répond
    game.next(); // fin
    assert.equal(game.status, 'ended');
    assert.ok(bob.last('game-end'));
    assert.equal(ended?.answers.length, 2);
    assert.deepEqual(
      ended?.players.map((p) => p.nickname),
      ['Alice', 'Bob'],
    );
  });
});
