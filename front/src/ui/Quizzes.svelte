<script lang="ts">
  import type { GameResult, QuizSummary } from '@quiz-arena/shared';
  import { api } from '../composition.ts';
  import Leaderboard from './Leaderboard.svelte';
  import { button, card, input, primary } from './styles.ts';

  let quizzes = $state<QuizSummary[]>([]);
  let history = $state<GameResult[]>([]);
  let title = $state('');
  let error = $state('');

  async function load() {
    [quizzes, history] = await Promise.all([api.listQuizzes(), api.history()]);
  }

  async function run(action: () => Promise<unknown>) {
    try {
      error = '';
      await action();
    } catch (e) {
      error = (e as Error).message;
    }
  }

  const create = () => run(async () => (location.hash = `#/admin/quiz/${(await api.createQuiz(title)).id}`));
  const launch = (id: number) => run(async () => (location.hash = `#/host/${(await api.openGame(id)).code}`));
  const remove = (quiz: QuizSummary) =>
    run(async () => {
      if (confirm(`Supprimer « ${quiz.title} » ?`)) await api.deleteQuiz(quiz.id);
      await load();
    });

  load();
</script>

<h1 class="mb-4 text-3xl font-bold">Mes quiz</h1>
<form class="mb-4 flex gap-2" onsubmit={(e) => (e.preventDefault(), create())}>
  <input class="{input} flex-1" placeholder="Titre du nouveau quiz" bind:value={title} required />
  <button class={primary}>Créer</button>
</form>
{#if error}<p class="mb-4 text-red-600">{error}</p>{/if}

{#each quizzes as quiz (quiz.id)}
  <article class="{card} mb-3 flex items-center gap-2">
    <h2 class="flex-1 text-lg font-semibold">{quiz.title}</h2>
    <button class={primary} onclick={() => launch(quiz.id)}>▶ Lancer</button>
    <a class={button} href="#/admin/quiz/{quiz.id}">Modifier</a>
    <button class="{button} text-red-600" onclick={() => remove(quiz)}>Supprimer</button>
  </article>
{:else}
  <p class="text-slate-500">Aucun quiz pour le moment.</p>
{/each}

<h2 class="mt-8 mb-3 text-2xl font-bold">Historique des parties</h2>
{#each history as result (result.code)}
  <details class="{card} mb-2">
    <summary class="cursor-pointer font-semibold">{result.quizTitle} — partie {result.code}</summary>
    <Leaderboard entries={result.leaderboard} />
  </details>
{:else}
  <p class="text-slate-500">Aucune partie terminée.</p>
{/each}
