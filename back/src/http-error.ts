/** Erreur qui porte un code HTTP : le middleware d'erreurs la transforme en réponse JSON. */
export class HttpError extends Error {
  readonly status: number;

  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export const notFound = (what: string) => new HttpError(404, `${what} introuvable`);
export const forbidden = () => new HttpError(403, "Vous n'avez pas accès à cette ressource");
