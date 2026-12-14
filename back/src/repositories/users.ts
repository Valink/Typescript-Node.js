import type { User } from '@quiz-arene/shared';
import { isPgError, pool, UNIQUE_VIOLATION } from '../db/pg.ts';
import { HttpError } from '../http-error.ts';

const USER_COLUMNS = 'id, email, display_name AS "displayName"';

export async function createUser(email: string, passwordHash: string, displayName: string): Promise<User> {
  try {
    const { rows } = await pool.query<User>(
      `INSERT INTO users (email, password_hash, display_name) VALUES ($1, $2, $3) RETURNING ${USER_COLUMNS}`,
      [email, passwordHash, displayName],
    );
    return rows[0] as User;
  } catch (error) {
    if (isPgError(error, UNIQUE_VIOLATION)) throw new HttpError(409, 'Cet e-mail est déjà utilisé');
    throw error;
  }
}

export async function findUserByEmail(email: string): Promise<(User & { passwordHash: string }) | undefined> {
  const { rows } = await pool.query<User & { passwordHash: string }>(
    `SELECT ${USER_COLUMNS}, password_hash AS "passwordHash" FROM users WHERE email = $1`,
    [email],
  );
  return rows[0];
}

export async function findUserById(id: number): Promise<User | undefined> {
  const { rows } = await pool.query<User>(`SELECT ${USER_COLUMNS} FROM users WHERE id = $1`, [id]);
  return rows[0];
}
