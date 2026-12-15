// Erreur métier. Le domaine ne connaît pas HTTP : c'est l'adaptateur HTTP qui traduit `kind` en code de statut.
export type ErrorKind = 'invalid' | 'unauthorized' | 'forbidden' | 'not-found' | 'conflict';

export class AppError extends Error {
  readonly kind: ErrorKind;

  constructor(kind: ErrorKind, message: string) {
    super(message);
    this.kind = kind;
  }
}
