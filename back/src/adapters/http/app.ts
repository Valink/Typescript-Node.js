// Adaptateur HTTP : traduit les requêtes Express en appels aux services, et les AppError en codes HTTP.
import express, { type NextFunction, type Request, type Response, Router } from 'express';
import swaggerUi from 'swagger-ui-express';
import type { AuthService } from '../../application/auth.ts';
import type { GameService } from '../../application/games.ts';
import type { QuizService } from '../../application/quizzes.ts';
import { AppError, type ErrorKind } from '../../domain/errors.ts';
import { openApiDocument } from './openapi.ts';
import { credentialsSchema, gameSchema, idSchema, parse, questionSchema, quizSchema } from './validation.ts';

const STATUS: Record<ErrorKind, number> = {
  invalid: 400,
  unauthorized: 401,
  forbidden: 403,
  'not-found': 404,
  conflict: 409,
};

export function createApp(services: { auth: AuthService; quizzes: QuizService; games: GameService }) {
  const { auth, quizzes, games } = services;

  /** Middleware : refuse la requête sans jeton valide, sinon range l'id de l'utilisateur dans res.locals. */
  async function requireAuth(req: Request, res: Response, next: NextFunction) {
    const token = req.headers.authorization?.replace(/^Bearer /, '') ?? '';
    res.locals.userId = await auth.verify(token);
    next();
  }
  const userId = (res: Response): number => res.locals.userId;
  const id = (req: Request) => parse(idSchema, req.params.id);

  // Un Router est un mini-groupe de routes, avec ses propres middlewares, monté sous un préfixe.
  const authRouter = Router();
  authRouter.post('/register', async (req, res) => {
    res.status(201).json(await auth.register(parse(credentialsSchema, req.body)));
  });
  authRouter.post('/login', async (req, res) => {
    res.json(await auth.login(parse(credentialsSchema, req.body)));
  });

  const quizRouter = Router();
  quizRouter.use(requireAuth); // toutes les routes de ce Router sont protégées
  quizRouter.get('/', async (_req, res) => {
    res.json(await quizzes.list(userId(res)));
  });
  quizRouter.post('/', async (req, res) => {
    res.status(201).json(await quizzes.create(userId(res), parse(quizSchema, req.body).title));
  });
  quizRouter.get('/:id', async (req, res) => {
    const { ownerId: _, ...quiz } = await quizzes.ownedQuiz(id(req), userId(res));
    res.json(quiz);
  });
  quizRouter.patch('/:id', async (req, res) => {
    await quizzes.rename(id(req), userId(res), parse(quizSchema, req.body).title);
    res.status(204).end();
  });
  quizRouter.delete('/:id', async (req, res) => {
    await quizzes.remove(id(req), userId(res));
    res.status(204).end();
  });
  quizRouter.post('/:id/questions', async (req, res) => {
    res.status(201).json(await quizzes.addQuestion(id(req), userId(res), parse(questionSchema, req.body)));
  });

  const questionRouter = Router();
  questionRouter.use(requireAuth);
  questionRouter.put('/:id', async (req, res) => {
    await quizzes.replaceQuestion(id(req), userId(res), parse(questionSchema, req.body));
    res.status(204).end();
  });
  questionRouter.delete('/:id', async (req, res) => {
    await quizzes.removeQuestion(id(req), userId(res));
    res.status(204).end();
  });

  const gameRouter = Router();
  gameRouter.use(requireAuth);
  gameRouter.get('/', async (_req, res) => {
    res.json(await games.history(userId(res)));
  });
  gameRouter.post('/', async (req, res) => {
    res.status(201).json({ code: await games.open(parse(gameSchema, req.body).quizId, userId(res)) });
  });

  const app = express();
  app.use(express.json());
  app.use('/api/docs', swaggerUi.serve, swaggerUi.setup(openApiDocument));
  app.use('/api/auth', authRouter);
  app.use('/api/quizzes', quizRouter);
  app.use('/api/questions', questionRouter);
  app.use('/api/games', gameRouter);

  // Gestion centralisée des erreurs : quatre arguments, déclarée en dernier.
  app.use((error: unknown, _req: Request, res: Response, _next: NextFunction) => {
    if (error instanceof AppError) {
      res.status(STATUS[error.kind]).json({ error: error.message });
    } else if (error instanceof SyntaxError) {
      res.status(400).json({ error: 'JSON invalide' });
    } else {
      console.error(error); // la pile d'appels reste côté serveur
      res.status(500).json({ error: 'Erreur interne' });
    }
  });
  return app;
}
