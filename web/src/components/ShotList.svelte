<!-- The route so far, one row per article. -->
<script lang="ts">
  import type { Lie } from '@wiki-golf/shared';
  import LieTile from './LieTile.svelte';

  interface Props {
    start: string;
    shots: { lie: Lie; title: string }[];
    penalties?: number;
  }
  let { start, shots, penalties = 0 }: Props = $props();

  const WORD: Record<Lie, string> = {
    fairway: 'Fairway',
    rough: 'Rough',
    bunker: 'Bunker',
    holed: 'Holed',
    out_of_bounds: 'Out of bounds',
  };
  const label = (t: string) => t.replace(/_/g, ' ');
</script>

<ol class="shot-list">
  <li class="shot">
    <span class="n">Tee</span>
    <span class="t">{label(start)}</span>
  </li>
  {#each shots as shot, i (i)}
    <li class="shot">
      <span class="n">{i + 1}</span>
      <span class="t">{label(shot.title)}</span>
      <span class="lie">{WORD[shot.lie]}</span>
      <LieTile lie={shot.lie} size={30} />
    </li>
  {/each}
  {#if penalties > 0}
    <li class="shot">
      <span class="n">+{penalties}</span>
      <span class="t">{penalties === 1 ? 'Caddie hint' : 'Caddie hints'}</span>
      <LieTile lie="penalty" size={30} />
    </li>
  {/if}
</ol>
