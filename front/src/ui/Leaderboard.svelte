<script lang="ts">
  import type { LeaderboardEntry } from '@quiz-arena/shared';

  let { entries, me = '' }: { entries: LeaderboardEntry[]; me?: string } = $props();
</script>

<ol class="mx-auto my-4 max-w-md space-y-1 text-left">
  {#each entries as entry, i (entry.nickname)}
    <li class="flex rounded-lg bg-white px-4 py-2 shadow-sm {entry.nickname === me ? 'ring-2 ring-violet-600' : ''}">
      <span class="flex-1">{i + 1}. {entry.nickname}</span>
      <strong>{entry.score}</strong>
    </li>
  {/each}
</ol>
