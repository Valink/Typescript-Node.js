// Les ports du front : ce dont l'interface a besoin, sans dire comment c'est fait.
// Les composants Svelte n'importent que ces types et la racine de composition (composition.ts).
import type {
  AuthResponse,
  ClientToServerEvents,
  Credentials,
  GameResult,
  Question,
  QuestionInput,
  Quiz,
  QuizSummary,
  ServerToClientEvents,
} from '@quiz-arena/shared';
import type { Socket } from 'socket.io-client';

export interface Api {
  register(credentials: Credentials): Promise<AuthResponse>;
  login(credentials: Credentials): Promise<AuthResponse>;
  listQuizzes(): Promise<QuizSummary[]>;
  getQuiz(id: number): Promise<Quiz>;
  createQuiz(title: string): Promise<QuizSummary>;
  renameQuiz(id: number, title: string): Promise<void>;
  deleteQuiz(id: number): Promise<void>;
  addQuestion(quizId: number, input: QuestionInput): Promise<Question>;
  replaceQuestion(id: number, input: QuestionInput): Promise<void>;
  deleteQuestion(id: number): Promise<void>;
  openGame(quizId: number): Promise<{ code: string }>;
  history(): Promise<GameResult[]>;
}

/** Une connexion temps réel typée par les événements du contrat partagé. */
export type GameSocket = Socket<ServerToClientEvents, ClientToServerEvents>;
