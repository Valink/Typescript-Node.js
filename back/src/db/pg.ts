import pg, { type PoolClient } from 'pg';
import { config } from '../config.ts';

/** Pool de connexions : chaque requête emprunte une connexion puis la rend. */
export const pool = new pg.Pool({ connectionString: config.databaseUrl });

/** Exécute `work` dans une transaction : tout est validé, ou rien. */
export async function withTransaction<T>(work: (client: PoolClient) => Promise<T>): Promise<T> {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

/** Code PostgreSQL d'une violation de contrainte d'unicité. */
export const UNIQUE_VIOLATION = '23505';

export function isPgError(error: unknown, code: string): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === code;
}
