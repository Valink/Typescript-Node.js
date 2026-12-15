// Adaptateur HTTP : implémente le port Api avec fetch.
import type { ApiError } from '@quiz-arena/shared';
import type { Api } from '../ports.ts';

export function createHttpApi(getToken: () => string, onUnauthorized: () => void): Api {
  async function request<T>(method: string, path: string, body?: unknown): Promise<T> {
    const response = await fetch(`/api${path}`, {
      method,
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${getToken()}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    if (response.status === 401) onUnauthorized();
    if (!response.ok) throw new Error(((await response.json()) as ApiError).error);
    return (response.status === 204 ? undefined : await response.json()) as T;
  }

  return {
    register: (credentials) => request('POST', '/auth/register', credentials),
    login: (credentials) => request('POST', '/auth/login', credentials),
    listQuizzes: () => request('GET', '/quizzes'),
    getQuiz: (id) => request('GET', `/quizzes/${id}`),
    createQuiz: (title) => request('POST', '/quizzes', { title }),
    renameQuiz: (id, title) => request('PATCH', `/quizzes/${id}`, { title }),
    deleteQuiz: (id) => request('DELETE', `/quizzes/${id}`),
    addQuestion: (quizId, input) => request('POST', `/quizzes/${quizId}/questions`, input),
    replaceQuestion: (id, input) => request('PUT', `/questions/${id}`, input),
    deleteQuestion: (id) => request('DELETE', `/questions/${id}`),
    openGame: (quizId) => request('POST', '/games', { quizId }),
    history: () => request('GET', '/games'),
  };
}
