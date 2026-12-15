import { randomInt } from 'node:crypto';
import { AppError } from '../domain/errors.ts';
import { Game } from '../domain/game.ts';
import type { GameResultRepository } from './ports.ts';
import type { QuizService } from './quizzes.ts';

const CODE_LETTERS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // sans 0/O ni 1/I/L, faciles à confondre

export function createGameService(quizService: QuizService, results: GameResultRepository) {
  // shortcut: parties en mémoire, perdues au redémarrage du serveur ; suffisant pour des parties de quelques minutes.
  const games = new Map<string, Game>();

  return {
    async open(quizId: number, userId: number): Promise<string> {
      const quiz = await quizService.ownedQuiz(quizId, userId);
      if (quiz.questions.length === 0) throw new AppError('invalid', 'Ajoutez au moins une question');
      const code = Array.from({ length: 6 }, () => CODE_LETTERS[randomInt(CODE_LETTERS.length)]).join('');
      games.set(code, new Game(code, quiz, userId));
      return code;
    },

    find(code: string): Game {
      const game = games.get(code.toUpperCase());
      if (!game) throw new AppError('not-found', 'Partie introuvable');
      return game;
    },

    async finish(game: Game): Promise<void> {
      games.delete(game.code);
      await results.save({
        code: game.code,
        quizId: game.quiz.id,
        quizTitle: game.quiz.title,
        hostId: game.hostId,
        leaderboard: game.leaderboard(),
      });
    },

    history: (userId: number) => results.listByHost(userId),
  };
}

export type GameService = ReturnType<typeof createGameService>;
