// Racine de composition du front : le seul endroit qui choisit les adaptateurs.
// Pour tester l'interface sans serveur, on brancherait ici un faux Api en mémoire.
import { io } from 'socket.io-client';
import { createHttpApi } from './adapters/http-api.ts';
import type { Api, GameSocket } from './ports.ts';
import { saveToken, session } from './session.svelte.ts';

export const api: Api = createHttpApi(
  () => session.token,
  () => saveToken(''),
);

export const connectGame = (): GameSocket => io();
