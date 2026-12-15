<script lang="ts">
  // Navigation par le hash de l'URL : #/admin, #/admin/quiz/3, #/host/K7Q2ZP ; sinon, l'écran joueur.
  import { saveToken, session } from '../session.svelte.ts';
  import Editor from './Editor.svelte';
  import Host from './Host.svelte';
  import Login from './Login.svelte';
  import Play from './Play.svelte';
  import Quizzes from './Quizzes.svelte';

  let hash = $state(location.hash);
  const quizId = $derived(hash.match(/^#\/admin\/quiz\/(\d+)$/)?.[1]);
  const hostCode = $derived(hash.match(/^#\/host\/(\w{6})$/)?.[1]);
  const admin = $derived(hash.startsWith('#/admin') || hostCode !== undefined);
</script>

<svelte:window onhashchange={() => (hash = location.hash)} />

{#if admin}
  <header class="flex items-center gap-6 bg-white px-6 py-3 shadow-sm">
    <a href="#/admin" class="text-xl font-extrabold text-violet-600">Quiz Arena</a>
    {#if session.token}
      <button class="ml-auto text-violet-600" onclick={() => saveToken('')}>Déconnexion</button>
    {/if}
  </header>
{/if}

<main class="mx-auto max-w-3xl p-6">
  {#if !admin}
    <Play />
  {:else if !session.token}
    <Login />
  {:else if hostCode}
    {#key hostCode}<Host code={hostCode} />{/key}
  {:else if quizId}
    {#key quizId}<Editor id={Number(quizId)} />{/key}
  {:else}
    <Quizzes />
  {/if}
</main>
