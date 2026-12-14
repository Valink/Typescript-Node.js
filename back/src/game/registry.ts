// Les parties en cours, indexées par leur code. Une Map en mémoire suffit :
// une partie dure quelques minutes et seul ce processus la manipule.
import type { Quiz } from '@quiz-arene/shared';
import { games as gameCollection } from '../db/mongo.ts';
import { generateGameCode } from './code.ts';
import { Game } from './game.ts';

const games = new Map<string, Game>();

const KEEP_ENDED_MS = 10 * 60_000; // l'animateur peut recharger le podium pendant 10 min
const MAX_AGE_MS = 4 * 60 * 60_000; // une partie abandonnée disparaît au bout de 4 h

export function createGame(quiz: Quiz, hostId: number): Game {
  let code = generateGameCode();
  while (games.has(code)) code = generateGameCode();

  const game = new Game({
    code,
    quiz,
    hostId,
    onEnd: (record) => {
      gameCollection.insertOne(record).catch((error: unknown) => {
        console.error(`Impossible d'enregistrer la partie ${code} dans MongoDB`, error);
      });
      setTimeout(() => games.delete(code), KEEP_ENDED_MS).unref();
    },
  });
  games.set(code, game);
  return game;
}

export function findGame(code: string): Game | undefined {
  return games.get(code.trim().toUpperCase());
}

setInterval(() => {
  const now = Date.now();
  for (const [code, game] of games) if (now - game.createdAt > MAX_AGE_MS) games.delete(code);
}, 60_000).unref();
