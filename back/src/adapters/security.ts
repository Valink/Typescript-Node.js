// Adaptateurs de sécurité : hachage scrypt (intégré à Node.js) et jetons JWT (bibliothèque jose).
import { randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { jwtVerify, SignJWT } from 'jose';
import type { PasswordHasher, TokenService } from '../application/ports.ts';
import { AppError } from '../domain/errors.ts';

const scryptAsync = promisify(scrypt) as (password: string, salt: Buffer, length: number) => Promise<Buffer>;

/** Format stocké : scrypt$<sel en base64>$<hash en base64> */
export const scryptHasher: PasswordHasher = {
  async hash(password) {
    const salt = randomBytes(16);
    return `scrypt$${salt.toString('base64')}$${(await scryptAsync(password, salt, 64)).toString('base64')}`;
  },
  async verify(password, stored) {
    const [, salt = '', hash = ''] = stored.split('$');
    const expected = Buffer.from(hash, 'base64');
    const actual = await scryptAsync(password, Buffer.from(salt, 'base64'), expected.length);
    return timingSafeEqual(actual, expected); // durée constante : ne révèle rien du hash
  },
};

export function createJwtTokens(secret: string): TokenService {
  const key = new TextEncoder().encode(secret);
  return {
    sign: (userId) =>
      new SignJWT().setProtectedHeader({ alg: 'HS256' }).setSubject(String(userId)).setExpirationTime('8h').sign(key),
    async verify(token) {
      try {
        const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
        return Number(payload.sub);
      } catch {
        throw new AppError('unauthorized', 'Jeton invalide ou expiré, reconnectez-vous');
      }
    },
  };
}
