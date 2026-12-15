// Types partagés entre le front et le back : le contrat de l'application.
// Uniquement des types (importés avec `import type`) : ce fichier disparaît à l'exécution.

// --- Modèle ------------------------------------------------------------------

export interface User {
  id: number;
  email: string;
}

export interface Question {
  id: number;
  text: string;
  choices: string[];
  /** Indice de la bonne réponse dans `choices`. Jamais envoyé aux joueurs. */
  answer: number;
}

export interface QuizSummary {
  id: number;
  title: string;
}

export interface Quiz extends QuizSummary {
  questions: Question[];
}

export interface LeaderboardEntry {
  nickname: string;
  score: number;
}

/** Une partie terminée, gardée dans l'historique (MongoDB ou fichier). */
export interface GameResult {
  code: string;
  quizId: number;
  quizTitle: string;
  hostId: number;
  leaderboard: LeaderboardEntry[];
}

// --- API REST ----------------------------------------------------------------

export interface Credentials {
  email: string;
  password: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface QuizInput {
  title: string;
}

export type QuestionInput = Omit<Question, 'id'>;

export interface ApiError {
  error: string;
}

// --- Temps réel (Socket.IO) ----------------------------------------------------

/** Ce que voit un joueur : la question sans la réponse. */
export interface PublicQuestion {
  text: string;
  choices: string[];
  index: number;
  total: number;
}

/** Réponse d'accusé de réception : Socket.IO rappelle la fonction passée en dernier argument. */
export type Ack = { ok: true } | { ok: false; error: string };

export interface ClientToServerEvents {
  join: (data: { code: string; nickname: string }, ack: (res: Ack) => void) => void;
  host: (data: { code: string; token: string }, ack: (res: Ack) => void) => void;
  next: (ack: (res: Ack) => void) => void;
  answer: (choice: number, ack: (res: Ack) => void) => void;
}

export interface ServerToClientEvents {
  players: (nicknames: string[]) => void;
  question: (question: PublicQuestion) => void;
  reveal: (data: { answer: number; leaderboard: LeaderboardEntry[] }) => void;
  end: (leaderboard: LeaderboardEntry[]) => void;
}
