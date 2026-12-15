<script lang="ts">
  // Écran du joueur, pensé pour un téléphone.
  import type { LeaderboardEntry, PublicQuestion } from '@quiz-arena/shared';
  import { connectGame } from '../composition.ts';
  import Leaderboard from './Leaderboard.svelte';
  import { CHOICE_COLORS, input, LETTERS, primary } from './styles.ts';

  let code = $state(new URLSearchParams(location.search).get('code') ?? '');
  let nickname = $state('');
  let joined = $state(false);
  let players = $state<string[]>([]);
  let question = $state<PublicQuestion>();
  let chosen = $state<number>();
  let answer = $state<number>();
  let leaderboard = $state<LeaderboardEntry[]>([]);
  let ended = $state(false);
  let error = $state('');

  const socket = connectGame();
  socket.on('players', (names) => (players = names));
  socket.on('question', (q) => ((question = q), (chosen = answer = undefined)));
  socket.on('reveal', (data) => ((answer = data.answer), (leaderboard = data.leaderboard)));
  socket.on('end', (final) => ((leaderboard = final), (ended = true)));
  $effect(() => () => socket.disconnect());

  async function join(event: SubmitEvent) {
    event.preventDefault();
    const res = await socket.emitWithAck('join', { code: code.toUpperCase(), nickname });
    if (res.ok) joined = true;
    else error = res.error;
  }

  async function choose(i: number) {
    chosen = i;
    const res = await socket.emitWithAck('answer', i);
    if (!res.ok) error = res.error;
  }
</script>

<section class="mx-auto max-w-md text-center">
  {#if error}<p class="mb-4 text-red-600">{error}</p>{/if}

  {#if !joined}
    <h1 class="my-8 text-4xl font-extrabold text-violet-600">Quiz Arena</h1>
    <form class="flex flex-col gap-3" onsubmit={join}>
      <input
        class="{input} text-center text-2xl font-bold uppercase tracking-widest"
        placeholder="CODE"
        maxlength="6"
        bind:value={code}
        required
      />
      <input class={input} placeholder="Votre pseudo" maxlength="20" bind:value={nickname} required />
      <button class="{primary} text-xl">Rejoindre</button>
    </form>
    <p class="mt-8 text-sm"><a class="text-violet-600" href="#/admin">Espace animateur</a></p>
  {:else if ended}
    <h1 class="text-3xl font-bold">Partie terminée</h1>
    <Leaderboard entries={leaderboard} me={nickname} />
  {:else if question}
    <p class="text-slate-500">Question {question.index + 1} / {question.total}</p>
    <h1 class="my-4 text-2xl font-bold">{question.text}</h1>
    <div class="grid gap-3">
      {#each question.choices as choice, i (i)}
        <button
          class="rounded-xl p-5 text-left text-lg font-bold text-white {CHOICE_COLORS[i]}
            {chosen !== undefined && chosen !== i ? 'opacity-30' : ''} {chosen === i ? 'ring-4 ring-slate-900' : ''}"
          disabled={chosen !== undefined}
          onclick={() => choose(i)}
        >
          {LETTERS[i]}. {choice}
        </button>
      {/each}
    </div>
    {#if answer !== undefined}
      <p class="mt-4 text-2xl font-bold {chosen === answer ? 'text-emerald-600' : 'text-red-600'}">
        {chosen === answer ? 'Bonne réponse !' : 'Raté…'}
      </p>
      <Leaderboard entries={leaderboard} me={nickname} />
    {:else if chosen !== undefined}
      <p class="mt-4 text-slate-500">Réponse enregistrée…</p>
    {/if}
  {:else}
    <p class="text-lg">Vous êtes <strong>{nickname}</strong>. La partie va commencer…</p>
    <ul class="my-4 flex flex-wrap justify-center gap-2">
      {#each players as name (name)}<li class="rounded-full bg-white px-3 py-1 font-semibold">{name}</li>{/each}
    </ul>
  {/if}
</section>
