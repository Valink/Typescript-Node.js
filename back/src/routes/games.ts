import type { GameCreated, GameHistoryItem, GameInfo } from '@quiz-arene/shared';
import { Router } from 'express';
import { games as gameCollection } from '../db/mongo.ts';
import { createGame, findGame } from '../game/registry.ts';
import { HttpError, notFound } from '../http-error.ts';
import { currentUserId, requireAuth } from '../middleware/auth.ts';
import { getQuiz } from '../repositories/quizzes.ts';
import { gameInput, parse } from '../validation.ts';

export const gamesRouter = Router();

/** Ouvre une partie : le quiz est chargé une fois, puis la partie vit en mémoire. */
gamesRouter.post('/', requireAuth, async (req, res) => {
  const userId = currentUserId(req);
  const { quizId } = parse(gameInput, req.body);
  const quiz = await getQuiz(quizId, userId);
  if (quiz.questions.length === 0) throw new HttpError(400, 'Ajoutez au moins une question avant de lancer une partie');
  const body: GameCreated = { code: createGame(quiz, userId).code };
  res.status(201).json(body);
});

/** Historique des parties terminées de l'animateur, lu dans MongoDB. */
gamesRouter.get('/', requireAuth, async (req, res) => {
  const docs = await gameCollection
    .find({ hostId: currentUserId(req) }, { projection: { answers: 0 } })
    .sort({ endedAt: -1 })
    .limit(50)
    .toArray();
  const body: GameHistoryItem[] = docs.map((doc) => ({
    id: String(doc._id),
    code: doc.code,
    quizId: doc.quizId,
    quizTitle: doc.quizTitle,
    startedAt: doc.startedAt.toISOString(),
    endedAt: doc.endedAt.toISOString(),
    leaderboard: doc.players,
  }));
  res.json(body);
});

/** Publique : permet au joueur de vérifier le code avant d'ouvrir la connexion temps réel. */
gamesRouter.get('/:code', (req, res) => {
  const game = findGame(req.params.code);
  if (!game) throw notFound('Partie');
  const body: GameInfo = {
    code: game.code,
    quizTitle: game.quiz.title,
    status: game.status,
    playerCount: game.playerCount,
  };
  res.json(body);
});
