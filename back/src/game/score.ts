export const MIN_POINTS = 500;
export const MAX_POINTS = 1000;

/**
 * Points d'une réponse : 0 si elle est fausse, sinon entre 500 et 1 000 selon la vitesse.
 * `elapsedMs` est mesuré par le serveur : un temps envoyé par le client serait falsifiable.
 */
export function computeScore(correct: boolean, elapsedMs: number, durationMs: number): number {
  if (!correct || durationMs <= 0) return 0;
  const remaining = Math.min(Math.max(durationMs - elapsedMs, 0), durationMs);
  return Math.round(MIN_POINTS + (MAX_POINTS - MIN_POINTS) * (remaining / durationMs));
}
