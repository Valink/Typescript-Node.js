import type { QuestionInput } from '@quiz-arena/shared';
import { AppError } from '../domain/errors.ts';
import type { QuizRepository } from './ports.ts';

export function createQuizService(quizzes: QuizRepository) {
  /** Règle métier : un animateur ne touche qu'à ses propres quiz. */
  async function ownedQuiz(quizId: number, userId: number) {
    const quiz = await quizzes.findById(quizId);
    if (!quiz) throw new AppError('not-found', 'Quiz introuvable');
    if (quiz.ownerId !== userId) throw new AppError('forbidden', "Ce quiz n'est pas le vôtre");
    return quiz;
  }

  async function ownedQuestion(questionId: number, userId: number) {
    const quizId = await quizzes.quizIdOfQuestion(questionId);
    if (quizId === undefined) throw new AppError('not-found', 'Question introuvable');
    await ownedQuiz(quizId, userId);
  }

  return {
    ownedQuiz,
    list: (userId: number) => quizzes.listByOwner(userId),
    create: (userId: number, title: string) => quizzes.create(userId, title),

    async rename(quizId: number, userId: number, title: string) {
      await ownedQuiz(quizId, userId);
      await quizzes.rename(quizId, title);
    },

    async remove(quizId: number, userId: number) {
      await ownedQuiz(quizId, userId);
      await quizzes.delete(quizId);
    },

    async addQuestion(quizId: number, userId: number, input: QuestionInput) {
      await ownedQuiz(quizId, userId);
      return quizzes.addQuestion(quizId, input);
    },

    async replaceQuestion(questionId: number, userId: number, input: QuestionInput) {
      await ownedQuestion(questionId, userId);
      await quizzes.replaceQuestion(questionId, input);
    },

    async removeQuestion(questionId: number, userId: number) {
      await ownedQuestion(questionId, userId);
      await quizzes.deleteQuestion(questionId);
    },
  };
}

export type QuizService = ReturnType<typeof createQuizService>;
