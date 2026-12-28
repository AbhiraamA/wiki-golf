<script lang="ts">
  import type { Lie } from '@wiki-golf/shared';
  import LieTile from './LieTile.svelte';
  import Sheet from './Sheet.svelte';

  let { onclose }: { onclose: () => void } = $props();

  const LIES: { lie: Lie; name: string; text: string }[] = [
    { lie: 'fairway', name: 'Fairway', text: 'One link closer to the target.' },
    { lie: 'rough', name: 'Rough', text: 'No closer, no farther.' },
    { lie: 'bunker', name: 'Bunker', text: 'Farther away than before.' },
    { lie: 'holed', name: 'Holed', text: 'You reached the target article.' },
  ];
</script>

<Sheet title="How to play" {onclose}>
  <div class="how">
    <p class="lead">
      You start on one Wikipedia article and have to reach another, using only the links in each
      article. Every link you tap is one stroke.
    </p>

    <h3>Where your ball lands</h3>
    <ul>
      {#each LIES as l (l.lie)}
        <li>
          <LieTile lie={l.lie} size={56} />
          <span><strong>{l.name}</strong> {l.text}</span>
        </li>
      {/each}
    </ul>

    <h3>Scoring</h3>
    <p>
      Par is the shortest possible route plus one stroke. Finish under par for a birdie or better.
      The round ends if you reach double par.
    </p>

    <h3>If you get stuck</h3>
    <p>
      <strong>Undo</strong> takes back your last shot, once per round. <strong>Hint</strong> marks a
      link that gets closer, for 1 stroke. <strong>Find a link</strong> searches the page for free.
    </p>
  </div>
</Sheet>

<style>
  .how {
    padding: 0 4px;
    font-size: 16px;
    line-height: 1.5;
  }
  .how p {
    margin: 0;
  }
  h3 {
    margin: 18px 0 6px;
    font-size: 17px;
  }
  ul {
    margin: 0;
    padding: 0;
    list-style: none;
    display: grid;
    gap: 8px;
  }
  li {
    display: flex;
    align-items: center;
    gap: 12px;
  }
  li :global(svg) {
    flex: none;
  }
</style>
