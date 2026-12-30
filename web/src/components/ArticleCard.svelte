<script lang="ts">
  import { WIKIS } from '@wiki-golf/shared';
  import { tick } from 'svelte';
  import type { ArticleModel, Node } from '../lib/article/types';
  import type { Game } from '../lib/game.svelte';
  import { reducedMotion } from '../lib/motion';
  import LinkText from './LinkText.svelte';

  let { game }: { game: Game } = $props();

  const article = $derived(game.article);
  const lang = $derived(game.hole ? WIKIS[game.hole.wiki].lang : 'simple');
  const label = (t: string) => t.replace(/_/g, ' ');

  let open = $state<Record<string, boolean>>({});
  let heading: HTMLHeadingElement | undefined = $state();
  let card: HTMLElement | undefined = $state();

  const linksOf = (paras: Node[][]) =>
    new Set(paras.flatMap((p) => p.flatMap((n) => ('l' in n ? [n.l] : []))));
  const count = (n: number) => (n === 0 ? 'No links' : n === 1 ? '1 link' : `${n} links`);

  /** If the intro has nothing to tap, open the first fold that does, so there is always a shot. */
  function firstOpen(a: ArticleModel | null): Record<string, boolean> {
    if (!a || linksOf(a.lead).size > 0) return {};
    const si = a.sections.findIndex((s) => linksOf(s.paras).size > 0);
    if (si >= 0) return { [`s${si}`]: true };
    return a.quickFacts.length ? { facts: true } : { more: true };
  }

  // A new page starts at its top, with folds shut and focus on its title.
  let seen = -1;
  $effect(() => {
    if (game.pageSeq === seen) return;
    seen = game.pageSeq;
    open = firstOpen(article);
    window.scrollTo(0, 0);
    heading?.focus({ preventScroll: true });
  });

  // Bring the caddie's link into view, opening the fold it sits in.
  $effect(() => {
    const hint = game.hint;
    if (!hint || !article) return;
    if (!linksOf(article.lead).has(hint)) {
      const si = article.sections.findIndex((s) => linksOf(s.paras).has(hint));
      const id =
        si >= 0 ? `s${si}` : article.quickFacts.includes(hint) ? 'facts' : ('more' as const);
      open = { [id]: true };
    }
    void tick().then(() => {
      card
        ?.querySelector(`[data-link="${CSS.escape(hint)}"]`)
        ?.scrollIntoView({ block: 'center', behavior: reducedMotion() ? 'auto' : 'smooth' });
    });
  });
</script>

{#snippet fold(id: string, name: string, links: number)}
  <h2 class="fold-head">
    <button
      type="button"
      class="fold"
      aria-expanded={open[id] ?? false}
      onclick={() => (open[id] = !open[id])}
    >
      <span class="fold-name">{name}</span>
      <span class="fold-count">{count(links)}</span>
      <span class="fold-mark" aria-hidden="true">{open[id] ? '−' : '+'}</span>
    </button>
  </h2>
{/snippet}

{#snippet chipFold(id: string, name: string, links: string[])}
  {@render fold(id, name, links.length)}
  {#if open[id]}
    <div class="chips">
      {#each links as t (t)}
        <button
          type="button"
          class="chip"
          class:hint={t === game.hint}
          class:loading={game.pending === t}
          disabled={game.busy}
          data-link={t}
          onpointerenter={() => game.prefetch(t)}
          onfocus={() => game.prefetch(t)}
          onclick={() => game.playLink(t)}
        >
          {label(t)}
        </button>
      {/each}
    </div>
  {/if}
{/snippet}

{#if article}
  {#key game.pageSeq}
    <article
      class="card {game.lastLie === 'bunker' ? 'anim-shake' : 'anim-slide'}"
      class:waiting={game.pending !== null}
      bind:this={card}
    >
      <h1 tabindex="-1" bind:this={heading}>{label(article.title)}</h1>
      {#if article.description}<p class="desc">{article.description}</p>{/if}

      <div class="body">
        {#each article.lead as para, i (i)}
          <p><LinkText {game} nodes={para} {lang} /></p>
        {/each}
        {#if article.allLinks.length === 0}
          <p>This page has no links to play. Undo the shot to go back.</p>
        {/if}
      </div>

      {#each article.sections as section, si (si)}
        {@render fold(`s${si}`, section.heading, linksOf(section.paras).size)}
        {#if open[`s${si}`]}
          <div class="body section-body">
            {#each section.paras as para, i (i)}
              <p><LinkText {game} nodes={para} {lang} /></p>
            {/each}
          </div>
        {/if}
      {/each}
      {#if article.quickFacts.length}
        {@render chipFold('facts', 'Quick facts', article.quickFacts)}
      {/if}
      {#if article.moreLinks.length}
        {@render chipFold('more', 'More links', article.moreLinks)}
      {/if}

      <p class="attrib">
        Text from
        <a
          href={`https://${lang}.wikipedia.org/w/index.php?oldid=${game.currentRevId}`}
          target="_blank"
          rel="noreferrer">{label(article.title)}</a
        >
        on Wikipedia (<a
          href={`https://${lang}.wikipedia.org/w/index.php?title=${encodeURIComponent(article.title)}&action=history`}
          target="_blank"
          rel="noreferrer">history</a
        >),
        <a href="https://creativecommons.org/licenses/by-sa/4.0/" target="_blank" rel="noreferrer"
          >CC BY-SA 4.0</a
        >. Shortened and reformatted for Wiki Golf.
      </p>
    </article>
  {/key}
{/if}
