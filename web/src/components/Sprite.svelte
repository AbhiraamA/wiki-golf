<!-- A pixel sprite as an SVG group. Place it inside an <svg class="px">. -->
<script lang="ts">
  import { runs } from '../lib/sprites';

  let { rows, x = 0, y = 0 }: { rows: readonly string[]; x?: number; y?: number } = $props();

  const rects = $derived(runs(rows));
</script>

{#each rects as r (`${r.x},${r.y}`)}
  <rect x={x + r.x} y={y + r.y} width={r.w} height="1" fill={r.fill} />
{/each}
