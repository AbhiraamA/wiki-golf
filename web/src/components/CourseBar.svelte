<!-- The course while you play. Each post on the fairway is one link, so the gap between the ball
and the flag is exactly how many links are left. -->
<script lang="ts">
  import { NO_ROUTE, type Lie } from '@wiki-golf/shared';
  import { untrack } from 'svelte';
  import type { Game } from '../lib/game.svelte';
  import { FLIGHT_MS, reducedMotion } from '../lib/motion';
  import { BALL, GOLFER, type Pose } from '../lib/sprites';
  import Flag from './Flag.svelte';
  import CloseIcon from './icons/CloseIcon.svelte';
  import Sprite from './Sprite.svelte';

  let { game }: { game: Game } = $props();

  const LEFT = 13; // % of the course width at the farthest post
  const RIGHT = 90; // % at the pin

  const name = (t: string | undefined) => (t ?? '').replace(/_/g, ' ');
  const target = $derived(name(game.hole?.target.title));
  const lost = $derived(game.toPin === NO_ROUTE);

  // The farthest the ball has been this round. One spare post sits behind the tee for a first
  // shot that goes backwards; the course stretches if the ball ends up farther than that.
  let farthest = $state(1);
  $effect(() => {
    if (game.shots.length === 0) farthest = game.maxDist + 1;
    else if (!lost && game.toPin > farthest) farthest = game.toPin;
  });

  const xOf = (d: number) => RIGHT - (Math.min(d, farthest) / farthest) * (RIGHT - LEFT);
  const posts = $derived(Array.from({ length: farthest }, (_, i) => i + 1));
  const ballX = $derived(xOf(game.toPin));

  // The golfer winds up while a shot is on its way, swings when it lands, then walks to the ball.
  let swinging = $state(false);
  let golferX = $state(LEFT);
  let seenShot = untrack(() => game.shotSeq);
  $effect(() => {
    const x = ballX;
    const struck = game.shotSeq !== seenShot && !reducedMotion();
    seenShot = game.shotSeq;
    swinging = struck;
    if (!struck) {
      golferX = x;
      return;
    }
    const t = setTimeout(() => {
      swinging = false;
      golferX = x;
    }, FLIGHT_MS);
    return () => clearTimeout(t);
  });
  const pose = $derived<Pose>(swinging ? 'through' : game.pending ? 'back' : 'address');

  const ground = $derived<Lie | null>(game.lastLie);

  const links = (n: number) => (n === 1 ? '1 link' : `${n} links`);
  const left = $derived(
    game.toPin === 1 ? `${target} is linked on this page.` : `${links(game.toPin)} to go.`,
  );
  const call = $derived.by((): { word: string; text: string } => {
    if (game.pending) return { word: 'Swing!', text: `Heading for ${name(game.pending)}…` };
    switch (game.call) {
      case 'start':
        return { word: 'Your shot', text: `Tap a link that might lead to ${target}.` };
      case 'resumed':
        return { word: 'Welcome back', text: lost ? 'Your round is as you left it.' : left };
      case 'fairway':
        return { word: 'Fairway!', text: `Closer. ${left}` };
      case 'rough':
        return { word: 'Rough', text: `No closer. ${left}` };
      case 'bunker':
        return { word: 'Bunker', text: `Farther away. ${left}` };
      case 'out_of_bounds':
        return {
          word: 'Out of bounds',
          text: game.mulliganLeft
            ? 'No route from here. Undo this shot.'
            : 'No known route from here. Try any link.',
        };
      case 'holed':
        return { word: 'In the hole!', text: `You reached ${target}.` };
      case 'mulligan':
        return { word: 'Undone', text: `That stroke is off your card. ${left}` };
      case 'caddie':
        return { word: 'Caddie', text: `Try the gold link: ${name(game.hint ?? '')}.` };
      case 'caddie-none':
        return { word: 'Caddie', text: 'None of the first 40 links get closer. 1 stroke added.' };
      case 'dead-link':
        return { word: 'No page there', text: 'That link can’t be played. No stroke counted.' };
      default:
        return { word: 'Not sent', text: 'Check your connection, then tap the link again.' };
    }
  });
  const tone = $derived(
    game.pending ? 'start' : game.call === 'caddie-none' ? 'caddie' : game.call,
  );
</script>

<header class="course-head">
  <div class="bar">
    <button
      class="icon-btn"
      type="button"
      aria-label="Leave the round (you can pick it up again)"
      onclick={() => game.backToTee()}
    >
      <CloseIcon />
    </button>
    <div class="goal">
      <p class="goal-name"><span class="goal-to">Get to</span> {target}</p>
      {#if game.hole?.target.shortDesc}<p class="goal-desc">{game.hole.target.shortDesc}</p>{/if}
    </div>
    <dl class="score">
      <div>
        <dt>Strokes</dt>
        <dd>{game.strokes}</dd>
      </div>
      <div>
        <dt>Par</dt>
        <dd>{game.hole?.par}</dd>
      </div>
    </dl>
  </div>

  <div
    class="course"
    role="img"
    aria-label={lost
      ? 'Your ball is out of bounds'
      : `Your ball is ${links(game.toPin)} from ${target}`}
  >
    <div class="trees"></div>
    <div class="fairway-band"></div>
    <div class="green-patch"></div>
    {#each posts as d (d)}
      <span class="post" class:tee={d === game.maxDist} style={`left:${xOf(d).toFixed(2)}%`}></span>
    {/each}
    <svg class="px pin" width="36" height="60" viewBox="0 0 12 20" aria-hidden="true">
      <rect x="0" y="18" width="7" height="2" fill="#142019" />
      <Flag x={3} y={19} height={18} />
    </svg>

    {#if ground && ground !== 'fairway' && ground !== 'holed' && !swinging}
      <span class="patch {ground}" style={`left:${ballX.toFixed(2)}%`}></span>
    {/if}

    <div class="mover golfer-mover" style={`--x:${golferX.toFixed(2)}`}>
      <svg class="px golfer" width="48" height="45" viewBox="0 0 16 15" aria-hidden="true">
        <Sprite rows={GOLFER[pose]} />
      </svg>
    </div>
    <div class="mover ball-mover" class:shot={swinging} style={`--x:${ballX.toFixed(2)}`}>
      {#key game.shotSeq}
        <svg
          class="px ball"
          class:fly={game.shotSeq > 0 && swinging}
          class:sink={ground === 'holed'}
          width="15"
          height="15"
          viewBox="0 0 5 5"
          aria-hidden="true"
        >
          <Sprite rows={BALL} />
        </svg>
      {/key}
    </div>
  </div>

  <p class="call" data-tone={tone} role="status">
    {#if game.practice}<span class="practice-chip">Practice</span>{/if}
    <span class="call-line"><strong>{call.word}</strong> {call.text}</span>
  </p>
</header>

<style>
  .course-head {
    position: sticky;
    top: 0;
    z-index: 3;
    background: var(--night);
    box-shadow: 0 4px 0 0 var(--shadow);
  }
  .bar {
    display: flex;
    align-items: center;
    gap: 4px;
    padding: 6px 16px 6px 4px;
  }
  .bar .icon-btn {
    flex: none;
  }
  .goal {
    flex: 1;
    min-width: 0;
  }
  .goal p {
    margin: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .goal-name {
    font-size: 18px;
    font-weight: 700;
    line-height: 1.25;
  }
  .goal-to {
    font-weight: 400;
    color: var(--mist);
  }
  .goal-desc {
    font-size: 13px;
    line-height: 1.3;
    color: var(--mist);
  }
  .score {
    flex: none;
    display: flex;
    gap: 12px;
    margin: 0 0 0 8px;
    text-align: center;
  }
  .score dt {
    font-size: 12px;
    color: var(--mist);
  }
  .score dd {
    margin: 0;
    font-size: 20px;
    font-weight: 700;
    line-height: 1.1;
    font-variant-numeric: tabular-nums;
  }

  .course {
    position: relative;
    height: 84px;
    overflow: hidden;
    container-type: inline-size;
    background: linear-gradient(#8ccfe0 0 26px, #b9e4e4 26px 40px, var(--grass) 40px);
  }
  .trees {
    position: absolute;
    inset: 28px 0 auto;
    height: 14px;
    background:
      linear-gradient(#4e9c6a, #4e9c6a) 0 6px / 100% 8px no-repeat,
      repeating-linear-gradient(
        90deg,
        transparent 0 18px,
        #4e9c6a 18px 54px,
        transparent 54px 96px,
        #4e9c6a 96px 114px,
        transparent 114px 150px
      );
  }
  .fairway-band {
    position: absolute;
    inset: 58px 0 auto;
    height: 18px;
    background: var(--fairway);
  }
  .green-patch {
    position: absolute;
    top: 54px;
    right: 0;
    width: 17%;
    height: 24px;
    background: var(--green);
  }
  .post {
    position: absolute;
    top: 70px;
    width: 4px;
    height: 10px;
    margin-left: -2px;
    background: var(--paper-bright);
    box-shadow: 0 2px 0 0 #1c5533;
  }
  .post.tee {
    background: var(--flag);
  }
  .pin {
    position: absolute;
    left: 90%;
    top: 8px;
    margin-left: -10px;
  }
  .patch {
    position: absolute;
    top: 60px;
    width: 44px;
    height: 12px;
    margin-left: -22px;
  }
  .patch.bunker {
    background: var(--sand);
    box-shadow:
      0 4px 0 -2px #c9a550,
      -4px 0 0 -2px var(--sand),
      4px 0 0 -2px var(--sand);
  }
  .patch.rough {
    background: repeating-linear-gradient(90deg, #1c5533 0 3px, var(--grass) 3px 7px);
  }
  .patch.out_of_bounds {
    background: linear-gradient(#3e7fb8 0 4px, #8ccfe0 4px 6px, #3e7fb8 6px);
  }

  .mover {
    position: absolute;
    left: 0;
    top: 0;
    transform: translateX(calc(var(--x) * 1cqw));
  }
  .golfer-mover {
    transition: transform 520ms steps(8, end);
  }
  .golfer {
    position: absolute;
    top: 24px;
    left: -45px;
  }
  .ball-mover {
    transition: transform 300ms steps(6, end);
  }
  .ball-mover.shot {
    transition: transform 720ms linear;
  }
  .ball {
    position: absolute;
    top: 55px;
    left: -7px;
  }
  .ball.fly {
    animation: flight-arc 720ms both;
  }
  .ball.sink:not(.fly) {
    visibility: hidden;
  }

  .call {
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: 40px;
    margin: 0;
    padding: 6px 16px;
    background: var(--paper);
    color: var(--ink);
    font-size: 15px;
    line-height: 1.3;
  }
  .call-line {
    min-width: 0;
    overflow-wrap: anywhere;
  }
  .call strong {
    margin-right: 4px;
    font-size: 17px;
  }
  .call[data-tone='fairway'],
  .call[data-tone='holed'] {
    background: var(--green);
  }
  .call[data-tone='rough'] {
    background: #1c5533;
    color: var(--paper-bright);
  }
  .call[data-tone='bunker'] {
    background: var(--sand);
  }
  .call[data-tone='caddie'] {
    background: var(--gold);
  }
  .call[data-tone='out_of_bounds'] {
    background: #8ccfe0;
  }
  .call[data-tone='dead-link'],
  .call[data-tone='failed'] {
    background: var(--flag-dark);
    color: var(--flag-ink);
  }
  .practice-chip {
    flex: none;
    padding: 2px 6px;
    background: var(--ink);
    color: var(--paper);
    font-size: 12px;
    font-weight: 700;
  }
  /* A short landscape phone needs the room for the article. */
  @media (max-height: 520px) {
    .course-head {
      position: static;
    }
  }
  @media (min-width: 1024px) {
    .course-head {
      grid-column: 1 / -1;
    }
    .bar {
      padding: 10px 20px 10px 8px;
    }
    .goal-name {
      font-size: 22px;
    }
    .call {
      padding: 6px 20px;
      font-size: 16px;
    }
  }
</style>
