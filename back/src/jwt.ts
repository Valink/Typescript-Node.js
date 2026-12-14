import { jwtVerify, SignJWT } from 'jose';
import { config } from './config.ts';
import { HttpError } from './http-error.ts';

const key = new TextEncoder().encode(config.jwtSecret);

/** Le jeton contient seulement l'identifiant de l'animateur (`sub`) et sa date d'expiration. */
export function signToken(userId: number): Promise<string> {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime('8h')
    .sign(key);
}

export async function verifyToken(token: string): Promise<number> {
  try {
    const { payload } = await jwtVerify(token, key, { algorithms: ['HS256'] });
    const userId = Number(payload.sub);
    if (Number.isInteger(userId)) return userId;
  } catch {
    // signature invalide, jeton expiré ou mal formé : même réponse dans tous les cas
  }
  throw new HttpError(401, 'Jeton invalide ou expiré, reconnectez-vous');
}
