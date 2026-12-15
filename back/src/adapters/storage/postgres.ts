// Adaptateurs PostgreSQL : comptes, quiz et questions (données relationnelles).
// Requêtes paramétrées ($1, $2…) uniquement : jamais de valeur concaténée dans le SQL.
import type { Question, QuizSummary, User } from '@quiz-arena/shared';
import pg from 'pg';
import type { QuizRepository, UserRepository } from '../../application/ports.ts';

export function createPool(connectionString: string) {
  return new pg.Pool({ connectionString });
}

type Pool = ReturnType<typeof createPool>;

export function createPgUserRepository(pool: Pool): UserRepository {
  return {
    async create(email, passwordHash) {
      const { rows } = await pool.query<User>(
        'INSERT INTO users (email, password_hash) VALUES ($1, $2) RETURNING id, email',
        [email, passwordHash],
      );
      return rows[0] as User;
    },
    async findByEmail(email) {
      const { rows } = await pool.query<User & { passwordHash: string }>(
        'SELECT id, email, password_hash AS "passwordHash" FROM users WHERE email = $1',
        [email],
      );
      return rows[0];
    },
  };
}

export function createPgQuizRepository(pool: Pool): QuizRepository {
  return {
    async listByOwner(ownerId) {
      const { rows } = await pool.query<QuizSummary>('SELECT id, title FROM quizzes WHERE owner_id = $1 ORDER BY id', [
        ownerId,
      ]);
      return rows;
    },
    async findById(id) {
      const quiz = await pool.query<QuizSummary & { ownerId: number }>(
        'SELECT id, title, owner_id AS "ownerId" FROM quizzes WHERE id = $1',
        [id],
      );
      if (!quiz.rows[0]) return undefined;
      const questions = await pool.query<Question>(
        'SELECT id, text, choices, answer FROM questions WHERE quiz_id = $1 ORDER BY id',
        [id],
      );
      return { ...quiz.rows[0], questions: questions.rows };
    },
    async create(ownerId, title) {
      const { rows } = await pool.query<QuizSummary>(
        'INSERT INTO quizzes (owner_id, title) VALUES ($1, $2) RETURNING id, title',
        [ownerId, title],
      );
      return rows[0] as QuizSummary;
    },
    async rename(id, title) {
      await pool.query('UPDATE quizzes SET title = $2 WHERE id = $1', [id, title]);
    },
    async delete(id) {
      await pool.query('DELETE FROM quizzes WHERE id = $1', [id]); // questions : ON DELETE CASCADE
    },
    async addQuestion(quizId, { text, choices, answer }) {
      const { rows } = await pool.query<Question>(
        'INSERT INTO questions (quiz_id, text, choices, answer) VALUES ($1, $2, $3, $4) RETURNING id, text, choices, answer',
        [quizId, text, choices, answer],
      );
      return rows[0] as Question;
    },
    async replaceQuestion(id, { text, choices, answer }) {
      await pool.query('UPDATE questions SET text = $2, choices = $3, answer = $4 WHERE id = $1', [
        id,
        text,
        choices,
        answer,
      ]);
    },
    async deleteQuestion(id) {
      await pool.query('DELETE FROM questions WHERE id = $1', [id]);
    },
    async quizIdOfQuestion(questionId) {
      const { rows } = await pool.query<{ quizId: number }>('SELECT quiz_id AS "quizId" FROM questions WHERE id = $1', [
        questionId,
      ]);
      return rows[0]?.quizId;
    },
  };
}
