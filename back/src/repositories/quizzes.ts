// Accès aux quiz, questions et choix dans PostgreSQL.
// Toutes les requêtes sont paramétrées ($1, $2…) : jamais de concaténation de valeurs dans le SQL.
import type {
  Question,
  QuestionInput,
  QuestionPatch,
  Quiz,
  QuizInput,
  QuizPatch,
  QuizReplaceInput,
  QuizSummary,
} from '@quiz-arene/shared';
import type { PoolClient } from 'pg';
import { pool, withTransaction } from '../db/pg.ts';
import { forbidden, notFound } from '../http-error.ts';

type Db = Pick<PoolClient, 'query'>;

interface QuizRow {
  id: number;
  title: string;
  description: string;
  updatedAt: Date;
}

// Une question et ses choix en une seule requête : json_agg regroupe les choix en tableau JSON.
const QUESTIONS_SQL = `
  SELECT qu.id, qu.position, qu.text, qu.time_limit_s AS "timeLimitS",
         COALESCE(
           json_agg(json_build_object('id', c.id, 'label', c.label, 'isCorrect', c.is_correct) ORDER BY c.id)
             FILTER (WHERE c.id IS NOT NULL),
           '[]'
         ) AS choices
  FROM questions qu
  LEFT JOIN choices c ON c.question_id = qu.id`;

/** 404 si le quiz n'existe pas, 403 s'il appartient à un autre animateur. */
export async function assertQuizOwner(quizId: number, userId: number, db: Db = pool): Promise<void> {
  const { rows } = await db.query<{ ownerId: number }>('SELECT owner_id AS "ownerId" FROM quizzes WHERE id = $1', [
    quizId,
  ]);
  const quiz = rows[0];
  if (!quiz) throw notFound('Quiz');
  if (quiz.ownerId !== userId) throw forbidden();
}

async function touchQuiz(quizId: number, db: Db): Promise<void> {
  await db.query('UPDATE quizzes SET updated_at = now() WHERE id = $1', [quizId]);
}

export async function listQuizzes(ownerId: number): Promise<QuizSummary[]> {
  const { rows } = await pool.query<QuizRow & { questionCount: number }>(
    `SELECT q.id, q.title, q.description, q.updated_at AS "updatedAt", count(qu.id)::int AS "questionCount"
     FROM quizzes q
     LEFT JOIN questions qu ON qu.quiz_id = q.id
     WHERE q.owner_id = $1
     GROUP BY q.id
     ORDER BY q.updated_at DESC`,
    [ownerId],
  );
  return rows.map((row) => ({ ...row, updatedAt: row.updatedAt.toISOString() }));
}

export async function getQuiz(quizId: number, userId: number, db: Db = pool): Promise<Quiz> {
  await assertQuizOwner(quizId, userId, db);
  const quiz = await db.query<QuizRow>(
    'SELECT id, title, description, updated_at AS "updatedAt" FROM quizzes WHERE id = $1',
    [quizId],
  );
  const questions = await db.query<Question>(
    `${QUESTIONS_SQL} WHERE qu.quiz_id = $1 GROUP BY qu.id ORDER BY qu.position`,
    [quizId],
  );
  const row = quiz.rows[0] as QuizRow;
  return { ...row, updatedAt: row.updatedAt.toISOString(), questions: questions.rows };
}

export async function createQuiz(ownerId: number, input: QuizInput): Promise<Quiz> {
  const { rows } = await pool.query<{ id: number }>(
    'INSERT INTO quizzes (owner_id, title, description) VALUES ($1, $2, $3) RETURNING id',
    [ownerId, input.title, input.description ?? ''],
  );
  return getQuiz((rows[0] as { id: number }).id, ownerId);
}

export async function patchQuiz(quizId: number, userId: number, patch: QuizPatch): Promise<Quiz> {
  await assertQuizOwner(quizId, userId);
  // COALESCE garde l'ancienne valeur quand le champ est absent du corps (PATCH = modification partielle).
  await pool.query(
    `UPDATE quizzes
     SET title = COALESCE($2, title), description = COALESCE($3, description), updated_at = now()
     WHERE id = $1`,
    [quizId, patch.title ?? null, patch.description ?? null],
  );
  return getQuiz(quizId, userId);
}

/** PUT = remplacement complet : on efface les questions et on réécrit tout, dans une transaction. */
export async function replaceQuiz(quizId: number, userId: number, input: QuizReplaceInput): Promise<Quiz> {
  return withTransaction(async (client) => {
    await assertQuizOwner(quizId, userId, client);
    await client.query('UPDATE quizzes SET title = $2, description = $3, updated_at = now() WHERE id = $1', [
      quizId,
      input.title,
      input.description,
    ]);
    await client.query('DELETE FROM questions WHERE quiz_id = $1', [quizId]);
    for (const [index, question] of input.questions.entries()) {
      await insertQuestion(client, quizId, index + 1, question);
    }
    return getQuiz(quizId, userId, client);
  });
}

export async function deleteQuiz(quizId: number, userId: number): Promise<void> {
  await assertQuizOwner(quizId, userId);
  await pool.query('DELETE FROM quizzes WHERE id = $1', [quizId]); // questions et choix : ON DELETE CASCADE
}

// --- Questions ---------------------------------------------------------------

async function insertQuestion(db: Db, quizId: number, position: number, input: QuestionInput): Promise<number> {
  const { rows } = await db.query<{ id: number }>(
    'INSERT INTO questions (quiz_id, position, text, time_limit_s) VALUES ($1, $2, $3, $4) RETURNING id',
    [quizId, position, input.text, input.timeLimitS],
  );
  const questionId = (rows[0] as { id: number }).id;
  await insertChoices(db, questionId, input.choices);
  return questionId;
}

async function insertChoices(db: Db, questionId: number, choices: QuestionInput['choices']): Promise<void> {
  for (const choice of choices) {
    await db.query('INSERT INTO choices (question_id, label, is_correct) VALUES ($1, $2, $3)', [
      questionId,
      choice.label,
      choice.isCorrect,
    ]);
  }
}

async function getQuestion(questionId: number, db: Db): Promise<Question> {
  const { rows } = await db.query<Question>(`${QUESTIONS_SQL} WHERE qu.id = $1 GROUP BY qu.id`, [questionId]);
  const question = rows[0];
  if (!question) throw notFound('Question');
  return question;
}

/** Trouve le quiz d'une question et vérifie que l'animateur en est le propriétaire. */
async function questionQuizId(questionId: number, userId: number, db: Db): Promise<number> {
  const { rows } = await db.query<{ quizId: number; ownerId: number }>(
    `SELECT qu.quiz_id AS "quizId", q.owner_id AS "ownerId"
     FROM questions qu JOIN quizzes q ON q.id = qu.quiz_id
     WHERE qu.id = $1`,
    [questionId],
  );
  const row = rows[0];
  if (!row) throw notFound('Question');
  if (row.ownerId !== userId) throw forbidden();
  return row.quizId;
}

/** Réécrit les positions 1, 2, 3… dans l'ordre donné. La contrainte d'unicité est vérifiée au COMMIT. */
async function writePositions(db: Db, orderedIds: number[]): Promise<void> {
  for (const [index, id] of orderedIds.entries()) {
    await db.query('UPDATE questions SET position = $2 WHERE id = $1', [id, index + 1]);
  }
}

async function orderedQuestionIds(db: Db, quizId: number): Promise<number[]> {
  const { rows } = await db.query<{ id: number }>('SELECT id FROM questions WHERE quiz_id = $1 ORDER BY position', [
    quizId,
  ]);
  return rows.map((row) => row.id);
}

export async function addQuestion(quizId: number, userId: number, input: QuestionInput): Promise<Question> {
  return withTransaction(async (client) => {
    await assertQuizOwner(quizId, userId, client);
    const { rows } = await client.query<{ next: number }>(
      'SELECT COALESCE(max(position), 0) + 1 AS next FROM questions WHERE quiz_id = $1',
      [quizId],
    );
    const questionId = await insertQuestion(client, quizId, (rows[0] as { next: number }).next, input);
    await touchQuiz(quizId, client);
    return getQuestion(questionId, client);
  });
}

export async function patchQuestion(questionId: number, userId: number, patch: QuestionPatch): Promise<Question> {
  return withTransaction(async (client) => {
    const quizId = await questionQuizId(questionId, userId, client);
    await client.query(
      'UPDATE questions SET text = COALESCE($2, text), time_limit_s = COALESCE($3, time_limit_s) WHERE id = $1',
      [questionId, patch.text ?? null, patch.timeLimitS ?? null],
    );
    if (patch.choices) {
      await client.query('DELETE FROM choices WHERE question_id = $1', [questionId]);
      await insertChoices(client, questionId, patch.choices);
    }
    if (patch.position !== undefined) {
      // Déplacer une question : on la retire de la liste puis on la réinsère à sa nouvelle place.
      const ids = (await orderedQuestionIds(client, quizId)).filter((id) => id !== questionId);
      const target = Math.min(patch.position, ids.length + 1) - 1;
      ids.splice(target, 0, questionId);
      await writePositions(client, ids);
    }
    await touchQuiz(quizId, client);
    return getQuestion(questionId, client);
  });
}

export async function deleteQuestion(questionId: number, userId: number): Promise<void> {
  await withTransaction(async (client) => {
    const quizId = await questionQuizId(questionId, userId, client);
    await client.query('DELETE FROM questions WHERE id = $1', [questionId]);
    await writePositions(client, await orderedQuestionIds(client, quizId)); // pas de trou dans la numérotation
    await touchQuiz(quizId, client);
  });
}
