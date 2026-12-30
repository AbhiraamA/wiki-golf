<script lang="ts">
  import type { Game } from '../lib/game.svelte';

  let { game, autofocus = false }: { game: Game; autofocus?: boolean } = $props();

  const inputId = $props.id();
  let query = $state('');
  let input: HTMLInputElement | undefined = $state();

  const links = $derived(game.article?.allLinks ?? []);
  const matches = $derived(
    links.filter((t) => {
      const q = query.trim().toLowerCase();
      return !q || t.replace(/_/g, ' ').toLowerCase().includes(q);
    }),
  );

  // A search belongs to the page it was typed on.
  $effect(() => {
    void game.pageSeq;
    query = '';
  });

  $effect(() => {
    if (autofocus) input?.focus();
  });
</script>

<label class="find-label" for={inputId}>
  Search the {links.length} links on this page (free)
</label>
<input
  bind:this={input}
  id={inputId}
  name="find-link"
  class="input"
  type="search"
  placeholder="Type part of a name…"
  autocomplete="off"
  bind:value={query}
/>
<div class="results" role="group" aria-label="Matching links">
  {#if matches.length === 0}
    <p class="empty">No link on this page matches “{query.trim()}”.</p>
  {:else}
    {#each matches as t (t)}
      <button
        type="button"
        class="result"
        disabled={game.busy}
        class:hint={t === game.hint}
        class:loading={game.pending === t}
        onclick={() => game.playLink(t)}
      >
        {t.replace(/_/g, ' ')}
      </button>
    {/each}
  {/if}
</div>
