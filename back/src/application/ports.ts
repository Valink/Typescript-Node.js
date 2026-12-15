// Les ports : ce dont l'application a besoin, décrit par des interfaces.
// Les adaptateurs (PostgreSQL, MongoDB, fichiers, scrypt, JWT…) les implémentent ;
// main.ts choisit lesquels brancher. L'application ne connaît aucune technologie.
import type { GameResult, Question, QuestionInput, Quiz, QuizSummary, User } from '@quiz-arena/shared';

export interface UserRepository {
  create(email: string, passwordHash: string): Promise<User>;
  findByEmail(email: string): Promise<(User & { passwordHash: string }) | undefined>;
}

export interface QuizRepository {
  listByOwner(ownerId: number): Promise<QuizSummary[]>;
  findById(id: number): Promise<(Quiz & { ownerId: number }) | undefined>;
  create(ownerId: number, title: string): Promise<QuizSummary>;
  rename(id: number, title: string): Promise<void>;
  delete(id: number): Promise<void>;
  addQuestion(quizId: number, input: QuestionInput): Promise<Question>;
  replaceQuestion(id: number, input: QuestionInput): Promise<void>;
  deleteQuestion(id: number): Promise<void>;
  /** Le quiz auquel appartient une question. */
  quizIdOfQuestion(questionId: number): Promise<number | undefined>;
}

export interface GameResultRepository {
  save(result: GameResult): Promise<void>;
  listByHost(hostId: number): Promise<GameResult[]>;
}

export interface PasswordHasher {
  hash(password: string): Promise<string>;
  verify(password: string, hash: string): Promise<boolean>;
}

export interface TokenService {
  sign(userId: number): Promise<string>;
  /** Renvoie l'identifiant de l'utilisateur, ou lève une AppError 'unauthorized'. */
  verify(token: string): Promise<number>;
}
