<script lang="ts">
  import type { Quiz } from '@quiz-arena/shared';
  import { api } from '../composition.ts';
  import QuestionForm from './QuestionForm.svelte';
  import { button, card, input, LETTERS } from './styles.ts';

  let { id }: { id: number } = $props();
  let quiz = $state<Quiz>();
  let editing = $state<number>();
  let error = $state('');

  async function run(action: () => Promise<unknown>) {
    try {
      error = '';
      await action();
      quiz = await api.getQuiz(id);
      editing = undefined;
    } catch (e) {
      error = (e as Error).message;
    }
  }

  run(async () => {});
</script>

<p class="mb-4"><a class="text-violet-600" href="#/admin">← Mes quiz</a></p>
{#if error}<p class="mb-4 text-red-600">{error}</p>{/if}

{#if quiz}
  <form class="mb-6 flex gap-2" onsubmit={(e) => (e.preventDefault(), run(() => api.renameQuiz(id, quiz!.title)))}>
    <input class="{input} flex-1 text-2xl font-bold" bind:value={quiz.title} required />
    <button class={button}>Renommer</button>
  </form>

  {#each quiz.questions as question, i (question.id)}
    <article class="{card} mb-3">
      {#if editing === question.id}
        <QuestionForm
          initial={question}
          onsave={(input) => run(() => api.replaceQuestion(question.id, input))}
          oncancel={() => (editing = undefined)}
        />
      {:else}
        <h3 class="font-semibold">{i + 1}. {question.text}</h3>
        <ul class="my-2 ml-4">
          {#each question.choices as choice, c (c)}
            <li class={c === question.answer ? 'font-bold text-emerald-600' : ''}>{LETTERS[c]}. {choice}</li>
          {/each}
        </ul>
        <button class={button} onclick={() => (editing = question.id)}>Modifier</button>
        <button class="{button} text-red-600" onclick={() => run(() => api.deleteQuestion(question.id))}>
          Supprimer
        </button>
      {/if}
    </article>
  {/each}

  <h2 class="mt-6 mb-2 text-xl font-bold">Nouvelle question</h2>
  <div class={card}>
    {#key quiz.questions.length}
      <QuestionForm onsave={(input) => run(() => api.addQuestion(id, input))} />
    {/key}
  </div>
{/if}
