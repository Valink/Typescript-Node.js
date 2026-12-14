// Types partagés entre le front et le back.
// Ce fichier ne contient que des types : il disparaît à l'exécution.
// Modifier un type ici fait apparaître les erreurs des deux côtés à la compilation.

// ---------------------------------------------------------------------------
// Modèle renvoyé par l'API REST
// ---------------------------------------------------------------------------

export interface User {
  id: number;
  email: string;
  displayName: string;
}

export interface AuthResponse {
  token: string;
  user: User;
}

export interface QuizSummary {
  id: number;
  title: string;
  description: string;
  questionCount: number;
  updatedAt: string; // date ISO 8601
}

export interface Choice {
  id: number;
  label: string;
  isCorrect: boolean;
}

export interface Question {
  id: number;
  position: number;
  text: string;
  timeLimitS: number;
  choices: Choice[];
}

export interface Quiz {
  id: number;
  title: string;
  description: string;
  updatedAt: string;
  questions: Question[];
}

export interface QuestionStats {
  questionId: number;
  text: string;
  answers: number;
  correct: number;
}

export interface QuizStats {
  games: number;
  questions: QuestionStats[];
}

export type GameStatus = 'lobby' | 'question' | 'reveal' | 'ended';

export interface GameCreated {
  code: string;
}

export interface GameInfo {
  code: string;
  quizTitle: string;
  status: GameStatus;
  playerCount: number;
}

export interface LeaderboardEntry {
  nickname: string;
  score: number;
}

export interface GameHistoryItem {
  id: string;
  code: string;
  quizId: number;
  quizTitle: string;
  startedAt: string;
  endedAt: string;
  leaderboard: LeaderboardEntry[];
}

/** Toute erreur de l'API a cette forme. */
export interface ApiError {
  error: string;
}

// ---------------------------------------------------------------------------
// Corps des requêtes
// ---------------------------------------------------------------------------

export interface CredentialsInput {
  email: string;
  password: string;
}

export interface RegisterInput extends CredentialsInput {
  displayName: string;
}

export interface QuizInput {
  title: string;
  description?: string | undefined;
}

export type QuizPatch = Partial<QuizInput>;

export interface ChoiceInput {
  label: string;
  isCorrect: boolean;
}

export interface QuestionInput {
  text: string;
  timeLimitS: number;
  choices: ChoiceInput[];
}

export type QuestionPatch = Partial<QuestionInput> & { position?: number | undefined };

export interface QuizReplaceInput {
  title: string;
  description: string;
  questions: QuestionInput[];
}

export interface GameInput {
  quizId: number;
}

// ---------------------------------------------------------------------------
// Protocole temps réel (WebSocket sur /ws)
// Chaque message porte un champ `type` : ce sont des unions discriminées.
// ---------------------------------------------------------------------------

/** Ce que voit un joueur : jamais la bonne réponse. */
export interface PublicQuestion {
  id: number;
  text: string;
  timeLimitS: number;
  choices: { id: number; label: string }[];
}

export type ClientMessage =
  | { type: 'join'; code: string; nickname: string }
  | { type: 'host:open'; code: string; token: string }
  | { type: 'host:next' }
  | { type: 'answer'; questionId: number; choiceId: number };

export type ServerMessage =
  | { type: 'joined'; code: string; quizTitle: string; players: string[] }
  | { type: 'player-joined'; nickname: string }
  | { type: 'player-left'; nickname: string }
  | {
      type: 'question';
      question: PublicQuestion;
      index: number;
      total: number;
      /** Temps restant au moment de l'envoi : les horloges du serveur et du client diffèrent. */
      remainingMs: number;
    }
  | { type: 'answer-received' }
  | { type: 'answer-count'; count: number; total: number }
  | {
      type: 'question-end';
      correctChoiceId: number;
      leaderboard: LeaderboardEntry[];
      /** Présent seulement pour un joueur : son résultat personnel. */
      you?: { points: number; score: number; rank: number };
      isLast: boolean;
    }
  | { type: 'game-end'; leaderboard: LeaderboardEntry[] }
  | { type: 'error'; message: string };
