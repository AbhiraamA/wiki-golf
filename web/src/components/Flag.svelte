<!-- The pin: a pole with a two-frame waving flag. `x`,`y` is the foot of the pole. -->
<script lang="ts">
  import { FLAG_A, FLAG_B } from '../lib/sprites';
  import Sprite from './Sprite.svelte';

  let { x, y, height = 13 }: { x: number; y: number; height?: number } = $props();
</script>

<rect {x} y={y - height} width="1" {height} fill="#142019" />
<g class="flag-a"><Sprite rows={FLAG_A} {x} y={y - height} /></g>
<g class="flag-b"><Sprite rows={FLAG_B} {x} y={y - height} /></g>

<style>
  .flag-b {
    visibility: hidden;
  }
  /* A gust, then still: the flag settles after a few seconds. */
  .flag-a {
    animation: flag-a 640ms steps(1, end) 6;
  }
  .flag-b {
    animation: flag-b 640ms steps(1, end) 6;
  }
  @keyframes flag-a {
    0% {
      visibility: visible;
    }
    50% {
      visibility: hidden;
    }
  }
  @keyframes flag-b {
    0% {
      visibility: hidden;
    }
    50% {
      visibility: visible;
    }
  }
</style>
