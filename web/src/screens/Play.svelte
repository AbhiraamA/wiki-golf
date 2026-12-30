<script lang="ts">
  import ArticleCard from '../components/ArticleCard.svelte';
  import Bag from '../components/Bag.svelte';
  import CaddieSheet from '../components/CaddieSheet.svelte';
  import CourseBar from '../components/CourseBar.svelte';
  import LinkResults from '../components/LinkResults.svelte';
  import Sheet from '../components/Sheet.svelte';
  import ShotList from '../components/ShotList.svelte';
  import FindIcon from '../components/icons/FindIcon.svelte';
  import type { Game } from '../lib/game.svelte';

  let { game }: { game: Game } = $props();

  let sheet = $state<'find' | 'caddie' | null>(null);

  // Playing a link closes the search, so the shot itself is on show.
  $effect(() => {
    if (game.pending) sheet = null;
  });
</script>

<section class="screen play" aria-label="Your round">
  <CourseBar {game} />

  <div class="play-body">
    <ArticleCard {game} />
    <div class="dock">
      <button type="button" class="tool find" onclick={() => (sheet = 'find')}>
        <FindIcon />
        <span class="tool-name">Find a link</span>
        <span class="tool-note">Free</span>
      </button>
      <Bag {game} oncaddie={() => (sheet = 'caddie')} />
    </div>
  </div>

  <aside class="aside" aria-label="Tools">
    <div class="tools"><Bag {game} oncaddie={() => (sheet = 'caddie')} /></div>
    <section class="panel">
      <h2 class="panel-title">Find a link</h2>
      <LinkResults {game} />
    </section>
    <section class="panel">
      <h2 class="panel-title">Your route</h2>
      <ShotList
        start={game.hole?.start.title ?? ''}
        shots={game.shots}
        penalties={game.penalties}
      />
    </section>
  </aside>
</section>

{#if sheet === 'find'}
  <div class="phone-only">
    <Sheet title="Find a link" onclose={() => (sheet = null)}>
      <LinkResults {game} autofocus />
    </Sheet>
  </div>
{:else if sheet === 'caddie'}
  <CaddieSheet {game} onclose={() => (sheet = null)} />
{/if}
