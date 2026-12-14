import { Router } from 'express';
import { currentUserId, requireAuth } from '../middleware/auth.ts';
import { deleteQuestion, patchQuestion } from '../repositories/quizzes.ts';
import { idParam, parse, questionPatch } from '../validation.ts';

export const questionsRouter = Router();
questionsRouter.use(requireAuth);

questionsRouter.patch('/:id', async (req, res) => {
  res.json(await patchQuestion(parse(idParam, req.params.id), currentUserId(req), parse(questionPatch, req.body)));
});

questionsRouter.delete('/:id', async (req, res) => {
  await deleteQuestion(parse(idParam, req.params.id), currentUserId(req));
  res.status(204).end();
});
