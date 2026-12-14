import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../http-error.ts';
import { verifyToken } from '../jwt.ts';

// Ajoute `userId` au type Request d'Express (fusion de déclarations).
declare global {
  namespace Express {
    interface Request {
      userId?: number;
    }
  }
}

/** Refuse la requête (401) si elle ne porte pas un jeton valide : `Authorization: Bearer <jeton>`. */
export async function requireAuth(req: Request, _res: Response, next: NextFunction): Promise<void> {
  const header = req.headers.authorization;
  if (!header?.startsWith('Bearer ')) throw new HttpError(401, 'Authentification requise');
  req.userId = await verifyToken(header.slice('Bearer '.length));
  next();
}

/** L'identifiant de l'animateur connecté, dans une route protégée par `requireAuth`. */
export function currentUserId(req: Request): number {
  if (req.userId === undefined) throw new HttpError(401, 'Authentification requise');
  return req.userId;
}
