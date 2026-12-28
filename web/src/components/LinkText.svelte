<!-- A run of article text. Links are real anchors so they wrap mid-line like the prose around them;
a plain click plays the link as a shot. -->
<script lang="ts">
  import type { Node } from '../lib/article/types';
  import type { Game } from '../lib/game.svelte';

  let { game, nodes, lang }: { game: Game; nodes: Node[]; lang: string } = $props();

  function play(e: MouseEvent, title: string) {
    if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return; // open Wikipedia as asked
    e.preventDefault();
    void game.playLink(title);
  }
</script>

{#each nodes as node, i (i)}{#if 't' in node}{node.t}{:else}<a
      class="wlink"
      class:hint={node.l === game.hint}
      class:loading={game.pending === node.l}
      aria-disabled={game.busy}
      data-link={node.l}
      href={`https://${lang}.wikipedia.org/wiki/${encodeURIComponent(node.l)}`}
      onpointerenter={() => game.prefetch(node.l)}
      onfocus={() => game.prefetch(node.l)}
      onclick={(e) => play(e, node.l)}>{node.s}</a
    >{/if}{/each}
