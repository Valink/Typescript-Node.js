<script lang="ts">
  // Écran de l'animateur pendant une partie, à projeter devant la salle.
  import type { LeaderboardEntry, PublicQuestion } from '@quiz-arena/shared';
  import { connectGame } from '../composition.ts';
  import { session } from '../session.svelte.ts';
  import Leaderboard from './Leaderboard.svelte';
  import { CHOICE_COLORS, LETTERS, primary } from './styles.ts';

  let { code }: { code: string } = $props();
  let players = $state<string[]>([]);
  let question = $state<PublicQuestion>();
  let answer = $state<number>();
  let leaderboard = $state<LeaderboardEntry[]>([]);
  let ended = $state(false);
  let error = $state('');

  const socket = connectGame();
  socket.on('players', (names) => (players = names));
  socket.on('question', (q) => ((question = q), (answer = undefined)));
  socket.on('reveal', (data) => ((answer = data.answer), (leaderboard = data.leaderboard)));
  socket.on('end', (final) => ((leaderboard = final), (ended = true)));
  $effect(() => {
    socket.emitWithAck('host', { code, token: session.token }).then((res) => !res.ok && (error = res.error));
  });
  $effect(() => () => socket.disconnect());

  // « localhost » ne mène nulle part depuis un téléphone : on affiche alors l'adresse du poste sur le Wi-Fi.
  const isLocal = ['localhost', '127.0.0.1'].includes(location.hostname);
  const joinUrls = isLocal && __LAN_URLS__.length > 0 ? __LAN_URLS__ : [location.origin];

  async function next() {
    const res = await socket.emitWithAck('next');
    if (!res.ok) error = res.error;
  }
</script>

{#if error}<p class="mb-4 text-red-600">{error}</p>{/if}

<section class="text-center">
  {#if ended}
    <h1 class="text-4xl font-bold">Podium</h1>
    <Leaderboard entries={leaderboard} />
    <a class={primary} href="#/admin">Retour à mes quiz</a>
  {:else if question}
    <p class="text-slate-500">Question {question.index + 1} / {question.total} · code {code}</p>
    <h1 class="my-4 text-3xl font-bold">{question.text}</h1>
    <div class="grid grid-cols-2 gap-3">
      {#each question.choices as choice, i (i)}
        <div
          class="rounded-xl p-5 text-left text-lg font-bold text-white {CHOICE_COLORS[i]}
            {answer !== undefined && answer !== i ? 'opacity-30' : ''}"
        >
          {LETTERS[i]}. {choice}
        </div>
      {/each}
    </div>
    {#if answer !== undefined}<Leaderboard entries={leaderboard} />{/if}
    <button class="{primary} mt-6 text-xl" onclick={next}>
      {answer === undefined ? 'Afficher la réponse' : 'Suivant'}
    </button>
  {:else}
    <p class="text-lg">Rejoignez sur <strong>{joinUrls.join(' ou ')}</strong> avec le code</p>
    <p class="my-4 text-7xl font-black tracking-widest text-violet-600">{code}</p>
    <h2 class="text-xl font-bold">{players.length} joueur(s)</h2>
    <ul class="my-4 flex flex-wrap justify-center gap-2">
      {#each players as name (name)}<li class="rounded-full bg-white px-3 py-1 font-semibold">{name}</li>{/each}
    </ul>
    <button class="{primary} text-xl" onclick={next} disabled={players.length === 0}>Commencer</button>
  {/if}
</section>
