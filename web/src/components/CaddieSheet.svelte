<script lang="ts">
  import type { Game } from '../lib/game.svelte';
  import Sheet from './Sheet.svelte';

  let { game, onclose }: { game: Game; onclose: () => void } = $props();

  const lastStroke = $derived(game.strokes + 1 >= (game.hole?.pickUp ?? Infinity));

  function ask() {
    onclose();
    void game.caddie();
  }
</script>

<Sheet title="Ask the caddie?" {onclose}>
  <p class="text">
    {#if lastStroke}
      A hint costs 1 stroke, and that would take you to the {game.hole?.pickUp}-stroke limit and end
      your round.
    {:else}
      The caddie checks the first 40 links on this page and marks one that gets closer. It costs 1
      stroke, even if none do.
    {/if}
  </p>
  <div class="choices">
    <button class="btn-primary" type="button" onclick={ask}>
      {lastStroke ? 'End round with a hint' : 'Get a hint for 1 stroke'}
    </button>
    <button class="btn-ghost on-paper" type="button" onclick={onclose}>Keep looking</button>
  </div>
</Sheet>

<style>
  .text {
    margin: 0 4px;
    font-size: 17px;
    line-height: 1.5;
  }
  .choices {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding: 8px 4px 0;
  }
</style>
