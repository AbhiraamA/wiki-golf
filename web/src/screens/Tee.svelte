<script lang="ts">
  import HowToPlaySheet from '../components/HowToPlaySheet.svelte';
  import TeeArt from '../components/TeeArt.svelte';
  import type { Game } from '../lib/game.svelte';

  let { game }: { game: Game } = $props();

  let howOpen = $state(false);

  const hole = $derived(game.hole);
  const streak = $derived(game.me?.streakCurrent ?? 0);
  const title = (t: string) => t.replace(/_/g, ' ');
</script>

<section class="screen tee" aria-labelledby="tee-title">
  <header class="topbar">
    <span class="wordmark" translate="no">Wiki Golf</span>
    <nav aria-label="Main">
      <button type="button" onclick={() => (howOpen = true)}>How to play</button>
      <button type="button" onclick={() => game.openView('archive')}>Past holes</button>
      <button type="button" onclick={() => game.openView('stats')}>Stats</button>
    </nav>
  </header>

  <div class="layout">
    <TeeArt swinging={game.teeing} />

    <div class="side">
      {#if game.loading}
        <h1 id="tee-title" class="state-title">Loading today’s hole…</h1>
      {:else if game.noHole}
        <h1 id="tee-title" class="state-title">Today’s hole isn’t ready yet</h1>
        <p class="state-text">Play a past hole while the greenkeeper finishes this one.</p>
        <div class="actions">
          <button class="btn-primary" type="button" onclick={() => game.openView('archive')}>
            Choose a past hole
          </button>
          <button class="btn-ghost" type="button" onclick={() => game.init()}>Check again</button>
        </div>
      {:else if !hole}
        <h1 id="tee-title" class="state-title">Can’t reach the course</h1>
        <p class="state-text">{game.error}</p>
        <div class="actions">
          <button class="btn-primary" type="button" onclick={() => game.init()}>Try again</button>
        </div>
      {:else}
        <p class="day">
          {game.dayLine}
          {#if hole.badge}<strong>{hole.badge.emoji} {hole.badge.label}</strong>{/if}
        </p>
        <div class="route">
          <h1 id="tee-title">
            <span class="leg">
              <span class="leg-label">Start at</span>
              <span class="leg-name">{title(hole.start.title)}</span>
              {#if hole.start.shortDesc}<span class="leg-desc">{hole.start.shortDesc}</span>{/if}
            </span>
            <span class="leg target">
              <span class="leg-label">Get to</span>
              <span class="leg-name" class:long={hole.target.title.length > 28}
                >{title(hole.target.title)}</span
              >
              {#if hole.target.shortDesc}<span class="leg-desc">{hole.target.shortDesc}</span>{/if}
            </span>
          </h1>
          <dl class="facts">
            <div>
              <dt>Par</dt>
              <dd>{hole.par} strokes</dd>
            </div>
            <div>
              <dt>Limit</dt>
              <dd>{hole.pickUp} strokes</dd>
            </div>
          </dl>
        </div>

        <p class="rule">
          {#if game.alreadyPlayed}
            You’ve played today’s hole. A new one opens at midnight.
          {:else}
            Get there by tapping links inside each article. Every tap is a stroke, and fewer is
            better.
          {/if}
        </p>
        {#if game.error}<p class="problem" role="alert">{game.error}</p>{/if}

        <div class="actions">
          {#if game.canResume}
            <button
              class="btn-primary"
              type="button"
              disabled={game.busy}
              onclick={() => game.resume()}
            >
              Continue your round
            </button>
          {:else if game.alreadyPlayed}
            <button class="btn-primary" type="button" onclick={() => game.seeResult()}>
              See your result
            </button>
            <button
              class="btn-ghost"
              type="button"
              disabled={game.busy}
              onclick={() => game.teeOff(true)}
            >
              Play it again for practice
            </button>
          {:else}
            <button
              class="btn-primary"
              type="button"
              disabled={game.busy}
              onclick={() => game.teeOff(false)}
            >
              Tee off
            </button>
          {/if}
        </div>
      {/if}
      <footer class="foot">
        {#if hole}
          <span>
            {streak > 0 ? `${streak}-day streak` : 'Finish today’s hole to start a streak'}
          </span>
        {/if}
        <button class="btn-text" type="button" onclick={() => game.openView('privacy')}>
          Privacy
        </button>
      </footer>
    </div>
  </div>
</section>

{#if howOpen}
  <HowToPlaySheet onclose={() => (howOpen = false)} />
{/if}

<style>
  .tee {
    padding: 8px 20px 12px;
  }
  .topbar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    min-height: 48px;
    margin-bottom: 8px;
  }
  .wordmark {
    font-family: var(--font-display);
    font-size: 23px;
    font-weight: 700;
    white-space: nowrap;
  }
  nav {
    display: flex;
    margin-right: -7px;
  }
  nav button {
    min-height: 44px;
    padding: 0 7px;
    border: 0;
    background: transparent;
    color: var(--mist-light);
    font-size: 14px;
    font-weight: 700;
    white-space: nowrap;
    cursor: pointer;
  }
  nav button:hover {
    color: var(--paper-bright);
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .layout,
  .side {
    flex: 1;
    display: flex;
    flex-direction: column;
  }
  .side {
    padding-top: 14px;
  }
  .day {
    margin: 0 0 10px;
    font-size: 15px;
    color: var(--mist);
  }
  .day strong {
    margin-left: 6px;
    color: var(--gold);
  }
  /* The route is written up like a scorecard. */
  .route {
    background: var(--paper);
    color: var(--ink);
    box-shadow: var(--frame);
  }
  .route h1 {
    margin: 0;
    font-size: inherit;
    font-weight: 400;
  }
  .leg {
    display: grid;
    grid-template-columns: 68px minmax(0, 1fr);
    align-items: baseline;
    padding: 10px 14px;
  }
  .leg-label {
    font-size: 15px;
    color: var(--ink-soft);
  }
  .leg-name {
    font-size: 22px;
    font-weight: 700;
    line-height: 1.15;
    overflow-wrap: anywhere;
    text-wrap: balance;
  }
  .target .leg-name {
    font-size: 28px;
  }
  .target .leg-name.long {
    font-size: 22px;
  }
  .leg-desc {
    grid-column: 2;
    margin-top: 2px;
    font-size: 15px;
    line-height: 1.35;
    color: var(--ink-soft);
  }
  .leg.target {
    border-top: 2px dashed var(--paper-line);
  }
  .facts {
    display: grid;
    grid-template-columns: 1fr 1fr;
    margin: 0;
    border-top: 2px solid var(--paper-line);
    font-size: 15px;
  }
  .facts div {
    display: flex;
    gap: 8px;
    padding: 9px 14px;
  }
  .facts div + div {
    border-left: 2px solid var(--paper-line);
  }
  .facts dt {
    color: var(--ink-soft);
  }
  .facts dd {
    margin: 0;
    font-weight: 700;
  }
  .rule,
  .state-text {
    margin: 16px 0 0;
    max-width: 46ch;
    font-size: 16px;
    line-height: 1.45;
    color: var(--mist-light);
  }
  .state-title {
    margin: 8px 0 0;
    font-size: 26px;
    line-height: 1.2;
  }
  .problem {
    margin: 12px 0 0;
    padding: 10px 12px;
    background: var(--flag-dark);
    color: var(--flag-ink);
    font-size: 15px;
  }
  .actions {
    display: flex;
    flex-direction: column;
    gap: 14px;
    padding-top: 20px;
  }
  .foot {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-top: auto;
    padding-top: 6px;
    color: var(--mist);
    font-size: 14px;
  }
  .foot .btn-text {
    margin-left: auto;
  }
  @media (min-width: 1024px) {
    .tee {
      padding: 20px 8px 28px;
    }
    nav {
      gap: 12px;
    }
    nav button {
      font-size: 16px;
    }
    .layout {
      flex: none;
      display: grid;
      grid-template-columns: minmax(0, 1.15fr) minmax(0, 1fr);
      gap: 40px;
      margin-top: 16px;
    }
    .side {
      padding-top: 0;
    }
    .target .leg-name {
      font-size: 34px;
    }
  }
</style>
