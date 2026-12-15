<script lang="ts">
  import type { Question, QuestionInput } from '@quiz-arena/shared';
  import { button, CHOICE_COLORS, input, LETTERS, primary } from './styles.ts';

  let {
    initial,
    onsave,
    oncancel,
  }: { initial?: Question; onsave: (input: QuestionInput) => void; oncancel?: () => void } = $props();

  // svelte-ignore state_referenced_locally (valeur de départ du formulaire, copiée une fois)
  let text = $state(initial?.text ?? '');
  let choices = $state(LETTERS.map((_, i) => initial?.choices[i] ?? ''));
  // svelte-ignore state_referenced_locally
  let answer = $state(initial?.answer ?? 0);

  function submit(event: SubmitEvent) {
    event.preventDefault();
    // On garde les choix remplis ; la bonne réponse est recalculée dans cette liste (le serveur revalide).
    const filled = choices.map((label, index) => ({ label, index })).filter((c) => c.label.trim());
    onsave({ text, choices: filled.map((c) => c.label), answer: filled.findIndex((c) => c.index === answer) });
  }
</script>

<form class="flex flex-col gap-2" onsubmit={submit}>
  <input class={input} placeholder="Intitulé de la question" bind:value={text} required />
  {#each LETTERS as letter, i (letter)}
    <label class="flex items-center gap-2">
      <span class="grid size-8 place-items-center rounded font-bold text-white {CHOICE_COLORS[i]}">{letter}</span>
      <input class="{input} flex-1" placeholder="Choix {letter}" bind:value={choices[i]} />
      <input type="radio" bind:group={answer} value={i} title="Bonne réponse" class="size-5" />
    </label>
  {/each}
  <div class="flex gap-2">
    <button class={primary}>Enregistrer</button>
    {#if oncancel}<button type="button" class={button} onclick={oncancel}>Annuler</button>{/if}
  </div>
</form>
