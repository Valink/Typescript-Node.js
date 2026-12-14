// Client HTTP typé : chaque fonction renvoie le type partagé que l'API promet.
import type {
  ApiError,
  AuthResponse,
  CredentialsInput,
  GameCreated,
  GameHistoryItem,
  GameInfo,
  Question,
  QuestionInput,
  QuestionPatch,
  Quiz,
  QuizInput,
  QuizPatch,
  QuizStats,
  QuizSummary,
  RegisterInput,
  User,
} from '@quiz-arene/shared';

const TOKEN_KEY = 'quiz-arene.token';

export const auth = {
  get token(): string | null {
    return localStorage.getItem(TOKEN_KEY);
  },
  save(token: string) {
    localStorage.setItem(TOKEN_KEY, token);
  },
  clear() {
    localStorage.removeItem(TOKEN_KEY);
  },
};

/** Erreur renvoyée par l'API, avec son code HTTP. */
export class ApiRequestError extends Error {
  readonly status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

/** Appelé quand le jeton est refusé (401) : l'interface renvoie vers la connexion. */
let onUnauthorized: () => void = () => {};
export function setUnauthorizedHandler(handler: () => void): void {
  onUnauthorized = handler;
}

async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
  const headers: Record<string, string> = {};
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  if (auth.token) headers.Authorization = `Bearer ${auth.token}`;

  let response: Response;
  try {
    response = await fetch(path, {
      method,
      headers,
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    });
  } catch {
    throw new ApiRequestError(0, 'Serveur injoignable, vérifiez votre connexion');
  }

  if (response.status === 204) return undefined as T;
  const data: unknown = await response.json().catch(() => null);
  if (!response.ok) {
    if (response.status === 401 && auth.token) {
      auth.clear();
      onUnauthorized();
    }
    const message = (data as ApiError | null)?.error ?? `Erreur ${response.status}`;
    throw new ApiRequestError(response.status, message);
  }
  return data as T;
}

export const api = {
  register: (input: RegisterInput) => request<AuthResponse>('POST', '/api/auth/register', input),
  login: (input: CredentialsInput) => request<AuthResponse>('POST', '/api/auth/login', input),
  me: () => request<User>('GET', '/api/me'),

  listQuizzes: () => request<QuizSummary[]>('GET', '/api/quizzes'),
  getQuiz: (id: number) => request<Quiz>('GET', `/api/quizzes/${id}`),
  createQuiz: (input: QuizInput) => request<Quiz>('POST', '/api/quizzes', input),
  patchQuiz: (id: number, patch: QuizPatch) => request<Quiz>('PATCH', `/api/quizzes/${id}`, patch),
  deleteQuiz: (id: number) => request<void>('DELETE', `/api/quizzes/${id}`),
  quizStats: (id: number) => request<QuizStats>('GET', `/api/quizzes/${id}/stats`),

  addQuestion: (quizId: number, input: QuestionInput) =>
    request<Question>('POST', `/api/quizzes/${quizId}/questions`, input),
  patchQuestion: (id: number, patch: QuestionPatch) => request<Question>('PATCH', `/api/questions/${id}`, patch),
  deleteQuestion: (id: number) => request<void>('DELETE', `/api/questions/${id}`),

  createGame: (quizId: number) => request<GameCreated>('POST', '/api/games', { quizId }),
  getGame: (code: string) => request<GameInfo>('GET', `/api/games/${encodeURIComponent(code)}`),
  history: () => request<GameHistoryItem[]>('GET', '/api/games'),
};
