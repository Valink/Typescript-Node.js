import type { AuthResponse, Credentials } from '@quiz-arena/shared';
import { AppError } from '../domain/errors.ts';
import type { PasswordHasher, TokenService, UserRepository } from './ports.ts';

export function createAuthService(users: UserRepository, hasher: PasswordHasher, tokens: TokenService) {
  return {
    async register({ email, password }: Credentials): Promise<AuthResponse> {
      if (await users.findByEmail(email)) throw new AppError('conflict', 'Cet e-mail est déjà utilisé');
      const user = await users.create(email, await hasher.hash(password));
      return { token: await tokens.sign(user.id), user };
    },

    async login({ email, password }: Credentials): Promise<AuthResponse> {
      const found = await users.findByEmail(email);
      // Même message que l'e-mail existe ou non : on ne révèle pas quels comptes existent.
      if (!found || !(await hasher.verify(password, found.passwordHash))) {
        throw new AppError('unauthorized', 'E-mail ou mot de passe incorrect');
      }
      return { token: await tokens.sign(found.id), user: { id: found.id, email: found.email } };
    },

    verify: (token: string) => tokens.verify(token),
  };
}

export type AuthService = ReturnType<typeof createAuthService>;
