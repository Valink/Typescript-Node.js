// Documentation OpenAPI (Swagger) : les corps de requête sont déduits des schémas Zod avec z.toJSONSchema.
// Ajouter une route = l'ajouter ici aussi ; changer un schéma met la documentation à jour toute seule.
import { z } from 'zod';
import { credentialsSchema, gameSchema, questionSchema, quizSchema } from './validation.ts';

const body = (schema: z.ZodType) => ({
  required: true,
  content: { 'application/json': { schema: z.toJSONSchema(schema, { io: 'input', unrepresentable: 'any' }) } },
});
const id = [{ name: 'id', in: 'path', required: true, schema: { type: 'integer' } }];
const auth = [{ bearer: [] }];
const ok = (status: number, description: string) => ({ [status]: { description } });

export const openApiDocument = {
  openapi: '3.1.0',
  info: { title: 'Quiz Arena', version: '1.0.0' },
  components: { securitySchemes: { bearer: { type: 'http', scheme: 'bearer' } } },
  paths: {
    '/api/auth/register': {
      post: {
        tags: ['auth'],
        summary: 'Créer un compte',
        requestBody: body(credentialsSchema),
        responses: ok(201, 'Jeton et utilisateur'),
      },
    },
    '/api/auth/login': {
      post: {
        tags: ['auth'],
        summary: 'Se connecter',
        requestBody: body(credentialsSchema),
        responses: ok(200, 'Jeton et utilisateur'),
      },
    },
    '/api/quizzes': {
      get: { tags: ['quiz'], summary: 'Mes quiz', security: auth, responses: ok(200, 'Liste') },
      post: {
        tags: ['quiz'],
        summary: 'Créer un quiz',
        security: auth,
        requestBody: body(quizSchema),
        responses: ok(201, 'Quiz créé'),
      },
    },
    '/api/quizzes/{id}': {
      get: {
        tags: ['quiz'],
        summary: 'Un quiz et ses questions',
        security: auth,
        parameters: id,
        responses: ok(200, 'Quiz'),
      },
      patch: {
        tags: ['quiz'],
        summary: 'Renommer',
        security: auth,
        parameters: id,
        requestBody: body(quizSchema),
        responses: ok(204, 'Renommé'),
      },
      delete: { tags: ['quiz'], summary: 'Supprimer', security: auth, parameters: id, responses: ok(204, 'Supprimé') },
    },
    '/api/quizzes/{id}/questions': {
      post: {
        tags: ['question'],
        summary: 'Ajouter une question',
        security: auth,
        parameters: id,
        requestBody: body(questionSchema),
        responses: ok(201, 'Question créée'),
      },
    },
    '/api/questions/{id}': {
      put: {
        tags: ['question'],
        summary: 'Remplacer une question',
        security: auth,
        parameters: id,
        requestBody: body(questionSchema),
        responses: ok(204, 'Remplacée'),
      },
      delete: {
        tags: ['question'],
        summary: 'Supprimer une question',
        security: auth,
        parameters: id,
        responses: ok(204, 'Supprimée'),
      },
    },
    '/api/games': {
      get: { tags: ['partie'], summary: 'Historique de mes parties', security: auth, responses: ok(200, 'Liste') },
      post: {
        tags: ['partie'],
        summary: 'Ouvrir une partie',
        security: auth,
        requestBody: body(gameSchema),
        responses: ok(201, 'Code de la partie'),
      },
    },
  },
};
