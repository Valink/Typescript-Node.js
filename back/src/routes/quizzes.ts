import type { QuizStats } from '@quiz-arene/shared';
import { Router } from 'express';
import { games } from '../db/mongo.ts';
import { currentUserId, requireAuth } from '../middleware/auth.ts';
import {
  addQuestion,
  createQuiz,
  deleteQuiz,
  getQuiz,
  listQuizzes,
  patchQuiz,
  replaceQuiz,
} from '../repositories/quizzes.ts';
import { idParam, parse, questionInput, quizInput, quizPatch, quizReplaceInput } from '../validation.ts';

export const quizzesRouter = Router();
quizzesRouter.use(requireAuth);

quizzesRouter.get('/', async (req, res) => {
  res.json(await listQuizzes(currentUserId(req)));
});

quizzesRouter.get('/:id', async (req, res) => {
  res.json(await getQuiz(parse(idParam, req.params.id), currentUserId(req)));
});

quizzesRouter.post('/', async (req, res) => {
  const quiz = await createQuiz(currentUserId(req), parse(quizInput, req.body));
  res.status(201).json(quiz);
});

quizzesRouter.patch('/:id', async (req, res) => {
  res.json(await patchQuiz(parse(idParam, req.params.id), currentUserId(req), parse(quizPatch, req.body)));
});

quizzesRouter.put('/:id', async (req, res) => {
  res.json(await replaceQuiz(parse(idParam, req.params.id), currentUserId(req), parse(quizReplaceInput, req.body)));
});

quizzesRouter.delete('/:id', async (req, res) => {
  await deleteQuiz(parse(idParam, req.params.id), currentUserId(req));
  res.status(204).end();
});

quizzesRouter.post('/:id/questions', async (req, res) => {
  const question = await addQuestion(parse(idParam, req.params.id), currentUserId(req), parse(questionInput, req.body));
  res.status(201).json(question);
});

/** Taux de bonnes réponses par question, calculé par MongoDB sur toutes les parties du quiz. */
quizzesRouter.get('/:id/stats', async (req, res) => {
  const quiz = await getQuiz(parse(idParam, req.params.id), currentUserId(req));
  const [gameCount, perQuestion] = await Promise.all([
    games.countDocuments({ quizId: quiz.id }),
    games
      .aggregate<{ _id: number; answers: number; correct: number }>([
        { $match: { quizId: quiz.id } },
        { $unwind: '$answers' },
        {
          $group: {
            _id: '$answers.questionId',
            answers: { $sum: 1 },
            correct: { $sum: { $cond: ['$answers.correct', 1, 0] } },
          },
        },
      ])
      .toArray(),
  ]);
  const byId = new Map(perQuestion.map((row) => [row._id, row]));
  const body: QuizStats = {
    games: gameCount,
    questions: quiz.questions.map((question) => ({
      questionId: question.id,
      text: question.text,
      answers: byId.get(question.id)?.answers ?? 0,
      correct: byId.get(question.id)?.correct ?? 0,
    })),
  };
  res.json(body);
});
