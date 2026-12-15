// Jeton de l'animateur connecté. Réactif ($state) et gardé dans localStorage entre deux visites.
const KEY = 'quiz-arena.token';

export const session = $state({ token: localStorage.getItem(KEY) ?? '' });

export function saveToken(token: string): void {
  session.token = token;
  if (token) localStorage.setItem(KEY, token);
  else localStorage.removeItem(KEY);
}
