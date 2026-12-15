// Schémas Zod : validation des entrées ET source de la documentation Swagger (openapi.ts).
// `satisfies z.ZodType<T>` vérifie que chaque schéma correspond au type partagé.
import type { Credentials, QuestionInput, QuizInput } from '@quiz-arena/shared';
import { z } from 'zod';
import { AppError } from '../../domain/errors.ts';

z.config(z.locales.fr());

export const credentialsSchema = z.object({
  email: z.email(),
  password: z.string().min(8),
}) satisfies z.ZodType<Credentials>;

export const quizSchema = z.object({ title: z.string().trim().min(1) }) satisfies z.ZodType<QuizInput>;

export const questionSchema = z
  .object({
    text: z.string().trim().min(1),
    choices: z.array(z.string().trim().min(1)).min(2).max(4),
    answer: z.int().min(0),
  })
  .refine((q) => q.answer < q.choices.length, {
    message: 'answer doit désigner un des choix',
  }) satisfies z.ZodType<QuestionInput>;

export const gameSchema = z.object({ quizId: z.int().positive() });

export const idSchema = z.coerce.number().int().positive();

/** Valide `data` ou lève une AppError 'invalid' (400) qui nomme le champ fautif. */
export function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  throw new AppError('invalid', `${issue?.path.join('.') || 'corps'} : ${issue?.message}`);
}
