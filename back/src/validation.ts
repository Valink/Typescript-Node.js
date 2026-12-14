// Validation des entrées avec Zod.
// `satisfies z.ZodType<T>` vérifie que chaque schéma correspond au type partagé :
// si le type change dans shared/, le compilateur signale le schéma à mettre à jour.
import type {
  ClientMessage,
  CredentialsInput,
  GameInput,
  QuestionInput,
  QuestionPatch,
  QuizInput,
  QuizPatch,
  QuizReplaceInput,
  RegisterInput,
} from '@quiz-arene/shared';
import { z } from 'zod';
import { HttpError } from './http-error.ts';

z.config(z.locales.fr());

/** Valide `data` ou lève une erreur 400 qui nomme le champ fautif. */
export function parse<T>(schema: z.ZodType<T>, data: unknown): T {
  const result = schema.safeParse(data);
  if (result.success) return result.data;
  const issue = result.error.issues[0];
  const field = issue?.path.join('.');
  const message = issue?.message ?? 'Données invalides';
  throw new HttpError(400, field ? `${field} : ${message}` : message);
}

export const idParam = z.coerce.number().int().positive();

const email = z.email().trim().toLowerCase();
const password = z.string().min(8).max(128);

export const credentialsInput = z.object({ email, password }) satisfies z.ZodType<CredentialsInput>;

export const registerInput = z.object({
  email,
  password,
  displayName: z.string().trim().min(1).max(50),
}) satisfies z.ZodType<RegisterInput>;

const title = z.string().trim().min(1).max(120);
const description = z.string().trim().max(500);

export const quizInput = z.object({
  title,
  description: description.optional(),
}) satisfies z.ZodType<QuizInput>;

export const quizPatch = quizInput.partial() satisfies z.ZodType<QuizPatch>;

const choices = z
  .array(z.object({ label: z.string().trim().min(1).max(80), isCorrect: z.boolean() }))
  .min(2)
  .max(4)
  .refine((list) => list.filter((choice) => choice.isCorrect).length === 1, {
    message: 'il faut exactement une bonne réponse',
  });

const questionFields = {
  text: z.string().trim().min(1).max(200),
  timeLimitS: z.number().int().min(5).max(120),
  choices,
};

export const questionInput = z.object(questionFields) satisfies z.ZodType<QuestionInput>;

export const questionPatch = z
  .object({
    ...questionFields,
    position: z.number().int().min(1),
  })
  .partial() satisfies z.ZodType<QuestionPatch>;

export const quizReplaceInput = z.object({
  title,
  description,
  questions: z.array(questionInput).max(50),
}) satisfies z.ZodType<QuizReplaceInput>;

export const gameInput = z.object({ quizId: z.number().int().positive() }) satisfies z.ZodType<GameInput>;

/** Les messages WebSocket se valident comme des corps de requête HTTP. */
export const clientMessage = z.discriminatedUnion('type', [
  z.object({
    type: z.literal('join'),
    code: z.string().trim().toUpperCase().length(6),
    nickname: z.string().trim().min(1).max(20),
  }),
  z.object({ type: z.literal('host:open'), code: z.string().trim().toUpperCase().length(6), token: z.string() }),
  z.object({ type: z.literal('host:next') }),
  z.object({
    type: z.literal('answer'),
    questionId: z.number().int(),
    choiceId: z.number().int(),
  }),
]) satisfies z.ZodType<ClientMessage>;
