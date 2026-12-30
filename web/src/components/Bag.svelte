<!-- The two helpers: undo a shot (mulligan), or pay a stroke for a hint (caddie). -->
<script lang="ts">
  import type { Game } from '../lib/game.svelte';
  import HintIcon from './icons/HintIcon.svelte';
  import UndoIcon from './icons/UndoIcon.svelte';

  let { game, oncaddie }: { game: Game; oncaddie: () => void } = $props();

  const canUndo = $derived(game.mulliganLeft && game.shots.length > 0 && !game.busy);
</script>

<button type="button" class="tool" disabled={!canUndo} onclick={() => game.mulligan()}>
  <UndoIcon />
  <span class="tool-name">Undo</span>
  <span class="tool-note">{game.mulliganLeft ? '1 left' : 'Used'}</span>
</button>
<button type="button" class="tool" disabled={game.busy} onclick={oncaddie}>
  <HintIcon />
  <span class="tool-name">Hint</span>
  <span class="tool-note">+1 stroke</span>
</button>
