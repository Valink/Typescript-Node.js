import { existsSync } from 'node:fs';
import path from 'node:path';
import express, { type NextFunction, type Request, type Response } from 'express';
import helmet from 'helmet';
import { config } from './config.ts';
import { HttpError, notFound } from './http-error.ts';
import { currentUserId, requireAuth } from './middleware/auth.ts';
import { findUserById } from './repositories/users.ts';
import { authRouter } from './routes/auth.ts';
import { gamesRouter } from './routes/games.ts';
import { questionsRouter } from './routes/questions.ts';
import { quizzesRouter } from './routes/quizzes.ts';

export const app = express();

app.disable('x-powered-by');
app.use(helmet());
app.use(express.json({ limit: '100kb' }));

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.use('/api/auth', authRouter);
app.get('/api/me', requireAuth, async (req, res) => {
  const user = await findUserById(currentUserId(req));
  if (!user) throw notFound('Utilisateur');
  res.json(user);
});
app.use('/api/quizzes', quizzesRouter);
app.use('/api/questions', questionsRouter);
app.use('/api/games', gamesRouter);

app.use('/api', (_req, res) => {
  res.status(404).json({ error: 'Route inconnue' });
});

// En production, le même serveur sert le front compilé (npm run build).
const frontDist = path.resolve(import.meta.dirname, '../../front/dist');
if (config.production && existsSync(frontDist)) {
  app.use(express.static(frontDist));
}

function bodyParserErrorType(error: unknown): string | undefined {
  if (typeof error === 'object' && error !== null && 'type' in error && typeof error.type === 'string') {
    return error.type;
  }
  return undefined;
}

// Gestion centralisée des erreurs : quatre arguments, déclarée en dernier.
// Express 5 y envoie aussi les erreurs des gestionnaires async.
app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
  if (error instanceof HttpError) {
    res.status(error.status).json({ error: error.message });
    return;
  }
  const type = bodyParserErrorType(error);
  if (type === 'entity.parse.failed') {
    res.status(400).json({ error: 'Le corps de la requête n’est pas du JSON valide' });
    return;
  }
  if (type === 'entity.too.large') {
    res.status(413).json({ error: 'Corps de requête trop volumineux' });
    return;
  }
  console.error(error); // la pile d'appels reste côté serveur, jamais envoyée au client
  res.status(500).json({ error: 'Erreur interne' });
});
