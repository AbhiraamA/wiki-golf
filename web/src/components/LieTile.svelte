<!-- A small tile showing where a ball came to rest. The same tile stands for that lie everywhere. -->
<script lang="ts">
  import type { Lie } from '@wiki-golf/shared';
  import { BALL } from '../lib/sprites';
  import Sprite from './Sprite.svelte';

  let { lie, size = 40 }: { lie: Lie | 'penalty'; size?: number } = $props();
</script>

<svg class="px" width={size} height={size * 0.6} viewBox="0 0 20 12" aria-hidden="true">
  {#if lie === 'fairway'}
    <rect width="20" height="12" fill="#86C98A" />
    <rect y="9" width="20" height="3" fill="#6DB574" />
    <Sprite rows={BALL} x={7} y={4} />
  {:else if lie === 'rough'}
    <rect width="20" height="12" fill="#2F7A4A" />
    <Sprite rows={BALL} x={7} y={4} />
    {#each [1, 4, 6, 9, 12, 15, 18] as x, i (x)}
      <rect {x} y={i % 2 ? 6 : 7} width="1" height="5" fill="#1C5533" />
    {/each}
  {:else if lie === 'bunker'}
    <rect width="20" height="12" fill="#2F7A4A" />
    <rect x="1" y="5" width="18" height="6" fill="#E9C977" />
    <rect x="3" y="4" width="14" height="8" fill="#E9C977" />
    <Sprite rows={BALL} x={7} y={3} />
    <rect x="5" y="7" width="9" height="2" fill="#D3AF58" />
  {:else if lie === 'out_of_bounds'}
    <rect width="20" height="12" fill="#3E7FB8" />
    <rect x="2" y="3" width="5" height="1" fill="#8CCFE0" />
    <rect x="13" y="9" width="5" height="1" fill="#8CCFE0" />
    <rect x="6" y="7" width="8" height="1" fill="#8CCFE0" />
    <rect x="8" y="5" width="4" height="2" fill="#FFFDF7" />
  {:else if lie === 'holed'}
    <rect width="20" height="12" fill="#B4E08A" />
    <rect x="6" y="8" width="8" height="2" fill="#142019" />
    <rect x="9" y="1" width="1" height="8" fill="#142019" />
    <rect x="10" y="1" width="5" height="3" fill="#E8452C" />
  {:else}
    <rect width="20" height="12" fill="#F6D77A" />
    <rect x="9" y="3" width="2" height="6" fill="#142019" />
    <rect x="7" y="5" width="6" height="2" fill="#142019" />
  {/if}
</svg>
