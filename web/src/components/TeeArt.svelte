<!-- The hole, seen from the tee. Teeing off plays the drive while the first article loads. -->
<script lang="ts">
  import { BALL, GOLFER } from '../lib/sprites';
  import Flag from './Flag.svelte';
  import Sprite from './Sprite.svelte';

  type Spot = readonly [x: number, y: number];
  type Span = readonly [x: number, width: number];
  const CLOUDS: Span[] = [
    [22, 10],
    [68, 8],
  ];
  const TREES: Span[] = [
    [2, 14],
    [34, 20],
    [62, 12],
    [82, 9],
    [108, 12],
  ];
  const TUFTS: Spot[] = [
    [6, 38],
    [20, 36],
    [44, 58],
    [58, 55],
    [82, 52],
    [98, 56],
    [112, 47],
    [104, 42],
    [50, 36],
  ];

  let { swinging = false }: { swinging?: boolean } = $props();
</script>

<div class="tee-art">
  <svg
    class="px"
    viewBox="0 0 120 64"
    preserveAspectRatio="xMidYMax slice"
    role="img"
    aria-label="A pixel golfer on the tee, facing a fairway that bends past two bunkers to the flag"
  >
    <rect width="120" height="16" fill="#8CCFE0" />
    <rect y="16" width="120" height="12" fill="#B9E4E4" />
    {#each CLOUDS as [x, w], i (x)}
      <rect x={x + 2} y={7 - i * 3} width={w} height="2" fill="#FFFDF7" />
      <rect {x} y={9 - i * 3} width={w + 6} height="2" fill="#FFFDF7" />
    {/each}
    <!-- tree line -->
    <rect y="26" width="120" height="5" fill="#4E9C6A" />
    {#each TREES as [x, w] (x)}
      <rect {x} y="23" width={w} height="3" fill="#4E9C6A" />
      <rect x={x + 3} y="21" width={w - 6} height="2" fill="#4E9C6A" />
    {/each}
    <!-- rough, with a few tufts -->
    <rect y="30" width="120" height="34" fill="#2F7A4A" />
    {#each TUFTS as [x, y] (x)}
      <rect {x} {y} width="1" height="2" fill="#1C5533" />
      <rect x={x + 2} y={y - 1} width="1" height="3" fill="#1C5533" />
    {/each}
    <!-- fairway, bending away to the green -->
    <rect x="0" y="54" width="46" height="10" fill="#86C98A" />
    <rect x="22" y="50" width="38" height="5" fill="#86C98A" />
    <rect x="42" y="46" width="32" height="5" fill="#86C98A" />
    <rect x="58" y="42" width="28" height="5" fill="#86C98A" />
    <rect x="70" y="38" width="26" height="5" fill="#86C98A" />
    <rect x="82" y="33" width="26" height="6" fill="#B4E08A" />
    <rect x="85" y="32" width="20" height="8" fill="#B4E08A" />
    <!-- bunkers -->
    <rect x="62" y="51" width="13" height="3" fill="#E9C977" />
    <rect x="64" y="50" width="9" height="5" fill="#E9C977" />
    <rect x="54" y="39" width="10" height="2" fill="#E9C977" />
    <rect x="56" y="38" width="6" height="4" fill="#E9C977" />
    <!-- tee box -->
    <rect x="3" y="57" width="26" height="5" fill="#B4E08A" />
    <rect x="96" y="36" width="4" height="1" fill="#142019" />
    <Flag x={97} y={36} height={14} />

    {#if swinging}
      <g class="wind"><Sprite rows={GOLFER.back} x={6} y={45} /></g>
      <g class="drive"><Sprite rows={GOLFER.through} x={6} y={45} /></g>
    {:else}
      <Sprite rows={GOLFER.address} x={6} y={45} />
    {/if}
    <g class="across" class:go={swinging}>
      <g class="up" class:go={swinging}><Sprite rows={BALL} x={19} y={55} /></g>
    </g>
  </svg>
</div>

<style>
  .tee-art {
    aspect-ratio: 120 / 64;
    box-shadow: var(--frame);
    overflow: hidden;
  }
  .tee-art svg {
    width: 100%;
    height: 100%;
  }
  .drive {
    visibility: hidden;
    animation: appear 1ms 180ms both;
  }
  .wind {
    animation: vanish 1ms 180ms both;
  }
  .across.go {
    animation: across 720ms linear 190ms both;
  }
  .up.go {
    animation: up 720ms linear 190ms both;
  }
  @keyframes appear {
    to {
      visibility: visible;
    }
  }
  @keyframes vanish {
    to {
      visibility: hidden;
    }
  }
  @keyframes across {
    to {
      transform: translateX(70px);
    }
  }
  /* A climb, a hang, then a drop on to the green, shrinking away into the distance. */
  @keyframes up {
    0% {
      transform: translateY(0);
      animation-timing-function: cubic-bezier(0.2, 0.7, 0.5, 1);
    }
    55% {
      transform: translateY(-46px);
      animation-timing-function: cubic-bezier(0.5, 0, 0.8, 0.4);
    }
    100% {
      transform: translateY(-21px);
    }
  }
</style>
