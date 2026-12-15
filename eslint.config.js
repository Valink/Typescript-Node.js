// ESLint (qualité du code) ; Prettier s'occupe seul de la mise en forme (eslint-config-prettier coupe les règles en conflit).
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import { defineConfig } from 'eslint/config';
import svelte from 'eslint-plugin-svelte';
import globals from 'globals';
import ts from 'typescript-eslint';

export default defineConfig(
  { ignores: ['**/dist/', 'data/'] },
  js.configs.recommended,
  ts.configs.recommended,
  svelte.configs.recommended,
  prettier,
  svelte.configs.prettier,
  { languageOptions: { globals: { ...globals.browser, ...globals.node } } },
  {
    files: ['**/*.svelte', '**/*.svelte.ts'],
    languageOptions: { parserOptions: { parser: ts.parser } },
    // TypeScript (svelte-check) vérifie déjà les noms non déclarés, y compris les globales de vite.config.ts
    rules: { 'no-undef': 'off' },
  },
  {
    // Les variables préfixées par _ sont volontairement inutilisées (ex. : `_next` d'un middleware d'erreurs).
    rules: { '@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_', varsIgnorePattern: '^_' }] },
  },
);
