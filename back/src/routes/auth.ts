import type { AuthResponse } from '@quiz-arene/shared';
import { Router } from 'express';
import { rateLimit } from 'express-rate-limit';
import { HttpError } from '../http-error.ts';
import { signToken } from '../jwt.ts';
import { hashPassword, verifyPassword } from '../passwords.ts';
import { createUser, findUserByEmail } from '../repositories/users.ts';
import { credentialsInput, parse, registerInput } from '../validation.ts';

export const authRouter = Router();

// Limite les essais de mots de passe : 30 requêtes par adresse IP toutes les 15 minutes.
const limiter = rateLimit({
  windowMs: 15 * 60_000,
  limit: 30,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  message: { error: 'Trop de tentatives, réessayez dans quelques minutes' },
});

authRouter.post('/register', limiter, async (req, res) => {
  const input = parse(registerInput, req.body);
  const user = await createUser(input.email, await hashPassword(input.password), input.displayName);
  const body: AuthResponse = { token: await signToken(user.id), user };
  res.status(201).json(body);
});

authRouter.post('/login', limiter, async (req, res) => {
  const input = parse(credentialsInput, req.body);
  const found = await findUserByEmail(input.email);
  // Même message que l'e-mail existe ou non : on ne révèle pas quels comptes existent.
  if (!found || !(await verifyPassword(input.password, found.passwordHash))) {
    throw new HttpError(401, 'E-mail ou mot de passe incorrect');
  }
  const { passwordHash: _, ...user } = found;
  const body: AuthResponse = { token: await signToken(user.id), user };
  res.json(body);
});
