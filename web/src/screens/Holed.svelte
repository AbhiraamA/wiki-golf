<script lang="ts">
  import { untrack } from 'svelte';
  import Flag from '../components/Flag.svelte';
  import LieTile from '../components/LieTile.svelte';
  import ShotList from '../components/ShotList.svelte';
  import Sprite from '../components/Sprite.svelte';
  import CloseIcon from '../components/icons/CloseIcon.svelte';
  import { untilTomorrow } from '../lib/dates';
  import type { Game } from '../lib/game.svelte';
  import { copyShare, shareText } from '../lib/share';
  import { BALL, GOLFER } from '../lib/sprites';

  let { game }: { game: Game } = $props();

  const result = $derived(game.result);
  const holed = $derived(result?.holed ?? false);
  const strokes = $derived(result?.strokes ?? 0);
  const penalties = $derived(Math.max(0, strokes - game.shots.length));
  const target = $derived((game.hole?.target.title ?? '').replace(/_/g, ' '));

  const COLORS = ['#E8452C', '#E9C977', '#8CCFE0', '#F4EBD0', '#86C98A'];
  // Confetti bursts out of the cup: [x drift, height, delay] per piece.
  const CONFETTI = Array.from({ length: 22 }, (_, i) => ({
    dx: ((i * 37) % 100) - 50,
    up: 26 + ((i * 53) % 34),
    delay: 900 + ((i * 29) % 160),
    fill: COLORS[i % COLORS.length],
  }));

  let shareState = $state<'idle' | 'copied' | 'blocked'>('idle');
  let word: HTMLHeadingElement | undefined = $state();
  $effect(() => untrack(() => word?.focus({ preventScroll: true })));

  function mmss(seconds: number): string {
    return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
  }

  const summary = $derived(
    holed
      ? `You reached ${target} in ${strokes} ${strokes === 1 ? 'stroke' : 'strokes'}. Par was ${result?.par}.`
      : `You hit the ${strokes}-stroke limit before reaching ${target}.`,
  );
  const shared = $derived(
    shareText(game.hole?.holeNo ?? 0, result?.word ?? '', strokes, result?.par ?? 0, game.shots),
  );

  async function share() {
    shareState = (await copyShare(shared)) ? 'copied' : 'blocked';
  }
</script>

{#if result}
  <section class="screen holed" aria-labelledby="result-word">
    <div class="close-row">
      <button
        class="icon-btn"
        type="button"
        aria-label="Back to the tee"
        onclick={() => game.backToTee()}
      >
        <CloseIcon />
      </button>
    </div>

    <div class="layout">
      <div class="scene">
        <svg
          class="px"
          viewBox="0 0 120 56"
          preserveAspectRatio="xMidYMax slice"
          aria-hidden="true"
        >
          <rect width="120" height="22" fill="#8CCFE0" />
          <rect y="22" width="120" height="12" fill="#B9E4E4" />
          <rect y="31" width="120" height="6" fill="#4E9C6A" />
          <rect x="6" y="28" width="24" height="3" fill="#4E9C6A" />
          <rect x="84" y="28" width="28" height="3" fill="#4E9C6A" />
          <rect y="36" width="120" height="20" fill="#86C98A" />
          <rect x="10" y="41" width="100" height="12" fill="#B4E08A" />
          <rect x="16" y="39" width="88" height="16" fill="#B4E08A" />
          <rect x="76" y="48" width="8" height="2" fill="#142019" />
          <Flag x={80} y={49} height={26} />
          {#if holed}
            <g class="until-in"><Sprite rows={GOLFER.address} x={24} y={36} /></g>
            <g class="once-in"><Sprite rows={GOLFER.cheer} x={24} y={36} /></g>
            <g class="putt"><Sprite rows={BALL} x={37} y={45} /></g>
            {#each CONFETTI as c, i (i)}
              <rect
                class="bit"
                x="79"
                y="46"
                width="2"
                height="2"
                fill={c.fill}
                style={`--dx:${c.dx}px;--up:${-c.up}px;animation-delay:${c.delay}ms`}
              />
            {/each}
          {:else}
            <Sprite rows={GOLFER.address} x={40} y={36} />
            <Sprite rows={BALL} x={53} y={46} />
          {/if}
        </svg>
      </div>

      <div class="side">
        <h1 class="result-word" id="result-word" tabindex="-1" bind:this={word}>{result.word}</h1>
        <p class="summary">{summary}</p>
        <div
          class="tiles"
          role="img"
          aria-label={`Your shots: ${game.shots.map((s) => s.lie.replace(/_/g, ' ')).join(', ')}`}
        >
          {#each game.shots as shot, i (i)}<LieTile lie={shot.lie} size={36} />{/each}
          {#each { length: penalties } as _, i (i)}<LieTile lie="penalty" size={36} />{/each}
        </div>

        <div class="actions">
          <button class="btn-primary" type="button" onclick={share}>
            {shareState === 'copied' ? 'Copied to clipboard' : 'Share result'}
          </button>
          {#if shareState === 'blocked'}
            <p class="note">Your browser blocked copying. Select this text instead:</p>
            <pre class="share-text">{shared}</pre>
          {/if}
          <button
            class="btn-ghost"
            type="button"
            disabled={game.busy}
            onclick={() => game.teeOff(true)}
          >
            Play it again for practice
          </button>
        </div>

        <section class="scorecard" aria-labelledby="route-title">
          <h2 id="route-title">Your route <span>{mmss(result.seconds ?? 0)}</span></h2>
          <ShotList start={game.hole?.start.title ?? ''} shots={game.shots} {penalties} />
        </section>

        <p class="note">
          {#if game.practice}
            This was a practice round, so your streak is unchanged.
          {:else}
            Next hole in {untilTomorrow()}.
            {#if typeof result.rarity === 'number'}
              Your route was rarer than {result.rarity}% of today’s finishers.
            {/if}
          {/if}
        </p>
      </div>
    </div>
  </section>
{/if}

<style>
  .holed {
    padding: 4px 20px 28px;
  }
  .close-row {
    display: flex;
    justify-content: flex-end;
    margin-right: -12px;
  }
  .scene {
    aspect-ratio: 120 / 56;
    box-shadow: var(--frame);
    overflow: hidden;
  }
  .scene svg {
    width: 100%;
    height: 100%;
  }
  .side {
    display: flex;
    flex-direction: column;
    padding-top: 22px;
  }
  .result-word {
    margin: 0;
    font-family: var(--font-display);
    font-size: clamp(44px, 13vw, 60px);
    font-weight: 700;
    line-height: 1;
    color: var(--sand);
    text-shadow: 4px 4px 0 var(--shadow);
    outline: none;
    animation: pop 420ms steps(5, end) 860ms both;
  }
  .summary {
    margin: 14px 0 0;
    font-size: 18px;
    line-height: 1.4;
  }
  .tiles {
    display: flex;
    flex-wrap: wrap;
    gap: 6px;
    margin-top: 16px;
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 14px;
    margin-top: 24px;
  }
  .scorecard {
    margin-top: 26px;
    padding: 14px 16px 6px;
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--frame);
  }
  .scorecard h2 {
    display: flex;
    justify-content: space-between;
    margin: 0 0 4px;
    font-size: 18px;
  }
  .scorecard h2 span {
    font-weight: 400;
    color: var(--ink-soft);
    font-variant-numeric: tabular-nums;
  }
  .note {
    margin: 18px 0 0;
    font-size: 15px;
    line-height: 1.45;
    color: var(--mist-light);
  }
  .actions .note {
    margin: 0;
  }
  .share-text {
    margin: 0;
    padding: 10px 12px;
    background: var(--paper-bright);
    color: var(--ink);
    font: inherit;
    white-space: pre-wrap;
    user-select: all;
  }

  .putt {
    animation: putt 860ms cubic-bezier(0.2, 0.6, 0.6, 1) both;
  }
  .until-in {
    animation: hide 1ms 860ms both;
  }
  .once-in {
    visibility: hidden;
    animation: show 1ms 860ms both;
  }
  .bit {
    opacity: 0;
    animation: burst 1100ms steps(14, end) both;
  }
  @keyframes putt {
    0% {
      transform: translate(0, 0);
      opacity: 1;
    }
    88% {
      transform: translate(41px, 0);
      opacity: 1;
    }
    99% {
      transform: translate(41px, 3px);
      opacity: 1;
    }
    100% {
      transform: translate(41px, 3px);
      opacity: 0;
    }
  }
  @keyframes hide {
    to {
      visibility: hidden;
    }
  }
  @keyframes show {
    to {
      visibility: visible;
    }
  }
  @keyframes burst {
    0% {
      transform: translate(0, 0);
      opacity: 1;
    }
    45% {
      transform: translate(calc(var(--dx) * 0.6), var(--up));
      opacity: 1;
    }
    100% {
      transform: translate(var(--dx), 8px);
      opacity: 0;
    }
  }
  /* Without motion, show how it ended: ball in the cup, golfer celebrating. */
  @media (prefers-reduced-motion: reduce) {
    .putt,
    .until-in {
      visibility: hidden;
    }
    .once-in {
      visibility: visible;
    }
  }
  @media (min-width: 1024px) {
    .holed {
      padding: 12px 8px 40px;
    }
    .layout {
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 40px;
      align-items: start;
    }
    .scene {
      position: sticky;
      top: 24px;
    }
    .side {
      padding-top: 0;
    }
  }
</style>
