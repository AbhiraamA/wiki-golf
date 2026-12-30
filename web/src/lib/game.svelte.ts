/** Client game state and flow (Svelte 5 runes). The server is the source of truth; this tracks
the current page, strokes and lie for rendering, and drives the screen transitions. */

import {
  HOLE_EPOCH_PLACEHOLDER,
  isLongHole,
  localDate,
  weekday,
  type HoleInfo,
  type Lie,
} from '@wiki-golf/shared';
import { api, ApiError, type Me, type RoundResult } from './api';
import { parseArticle } from './article/parse';
import type { ArticleModel } from './article/types';
import { shortDate, weekStart } from './dates';
import { animationPause, FLIGHT_MS } from './motion';
import {
  activeRound,
  allResults,
  clearActive,
  saveActive,
  savedResult,
  saveResult,
  toStored,
  type StoredResult,
} from './store';

/** The last thing that happened in the round; the course bar explains it in words. */
export type Call =
  'start' | 'resumed' | Lie | 'mulligan' | 'caddie' | 'caddie-none' | 'dead-link' | 'failed';
export type Screen = 'tee' | 'play' | 'holed';
export type View = 'home' | 'archive' | 'stats' | 'privacy';

const VIEWS: readonly View[] = ['archive', 'stats', 'privacy'];

/** Server refusals that mean "this link can't be played", as opposed to a connection problem. */
const DEAD_LINK = new Set([
  'unknown_link',
  'link_not_on_page',
  'impossible_shot',
  'page_unavailable',
  'no_page',
]);

export class Game {
  date = localDate();
  screen = $state<Screen>('tee');
  view = $state<View>('home');
  loading = $state(true);
  error = $state<string | null>(null);
  noHole = $state(false); // the server has no hole for this date

  hole = $state<HoleInfo | null>(null);
  me = $state<Me | null>(null);
  alreadyPlayed = $state(false); // ranked round for today already finished
  canResume = $state(false); // a round for this date was left unfinished in this browser
  teeing = $state(false); // the tee shot is playing while the round loads

  roundId = $state<string | null>(null);
  ranked = $state(true);
  practice = $state(false);

  article = $state<ArticleModel | null>(null);
  currentIdx = $state(0);
  currentRevId = $state(0);
  toPin = $state(0);
  maxDist = $state(1);
  strokes = $state(0); // score so far (shots + penalties)
  shotNo = $state(1); // next shot number
  shots = $state<{ lie: Lie; title: string }[]>([]);
  mulliganLeft = $state(true);
  hint = $state<string | null>(null);
  pending = $state<string | null>(null); // link currently being played (for instant feedback)
  call = $state<Call>('start');
  shotSeq = $state(0); // bumps on each shot, to launch the ball
  lastLie = $state<Lie | null>(null);
  pageSeq = $state(0); // bumps on each new page, to re-key animations
  busy = $state(false);

  result = $state<RoundResult | null>(null);

  /** Penalty strokes from the caddie: the score minus the shots actually played. */
  penalties = $derived(this.strokes - this.shots.length);

  // toPin at each page we left, so a mulligan can restore it (the server never sends distances twice).
  #toPinStack: number[] = [];
  // Titles we've already warmed on the server (via /api/page) so a click is a cache hit, not a
  // cold Wikimedia fetch. Kept across pages within a round; reset when a new round starts.
  // Not reactive: it's a private dedupe cache, never read from a template.
  // eslint-disable-next-line svelte/prefer-svelte-reactivity
  #prefetched = new Set<string>();

  /** e.g. "Hole 18, Friday" — or the plain date until the launch date fixes the numbering. */
  get dayLine(): string {
    if (!this.hole) return '';
    const day = weekday(this.hole.date);
    const long = isLongHole(this.hole.date) ? '. Sundays are the long hole.' : '';
    if (HOLE_EPOCH_PLACEHOLDER) return `${day}, ${shortDate(this.hole.date)}${long}`;
    return `Hole ${this.hole.holeNo}, ${day}${long}`;
  }

  async init(): Promise<void> {
    this.loading = true;
    this.error = null;
    this.noHole = false;
    try {
      const [hole, me] = await Promise.all([api.hole(this.date), api.me().catch(() => null)]);
      this.hole = hole;
      this.me = me;
      this.maxDist = hole.par - 1;
      this.alreadyPlayed = savedResult(hole.date) !== null;
      this.canResume = activeRound(hole.date) !== null;
    } catch (e) {
      this.hole = null;
      if (e instanceof ApiError && e.code === 'no_hole') this.noHole = true;
      else this.error = 'The hole didn’t load. Check your connection, then try again.';
    } finally {
      this.loading = false;
    }
  }

  async teeOff(practice = false): Promise<void> {
    if (!this.hole || this.busy) return;
    this.busy = true;
    this.error = null;
    this.teeing = this.screen === 'tee';
    try {
      // The tee shot covers the wait for the first article.
      const [r] = await Promise.all([
        api.startRound(this.date),
        animationPause(this.teeing ? FLIGHT_MS + 250 : 0),
      ]);
      this.roundId = r.roundId;
      this.ranked = r.ranked;
      this.practice = practice || !r.ranked;
      this.#showPage(r.page, r.html);
      this.toPin = this.maxDist;
      this.strokes = 0;
      this.shotNo = 1;
      this.shots = [];
      this.mulliganLeft = true;
      this.lastLie = null;
      this.result = null;
      this.#toPinStack = [];
      this.#prefetched.clear();
      this.call = 'start';
      this.#save();
      this.#enterPlay();
    } catch {
      this.error = 'The round didn’t start. Check your connection, then try again.';
    } finally {
      this.busy = false;
      this.teeing = false;
    }
  }

  /** Pick up a round that was left or refreshed part-way through. */
  async resume(): Promise<void> {
    const saved = this.hole ? activeRound(this.hole.date) : null;
    if (!saved || this.busy) return;
    this.busy = true;
    this.error = null;
    try {
      const page = await api.page(saved.page.title, this.date);
      this.roundId = saved.roundId;
      this.ranked = saved.ranked;
      this.practice = saved.practice;
      this.#showPage(page, page.html);
      this.toPin = saved.toPin;
      this.#toPinStack = [...saved.toPinStack];
      this.strokes = saved.strokes;
      this.shotNo = saved.shotNo;
      this.shots = saved.shots;
      this.mulliganLeft = saved.mulliganLeft;
      this.lastLie = null;
      this.result = null;
      this.#prefetched.clear();
      this.call = 'resumed';
      this.#enterPlay();
    } catch {
      this.error = 'Your round didn’t load. Check your connection, then try again.';
    } finally {
      this.busy = false;
    }
  }

  #enterPlay(): void {
    this.screen = 'play';
    if (location.hash !== '#play') history.pushState(null, '', '#play');
  }

  #showPage(page: { idx: number; title: string; revId: number }, html: string): void {
    this.article = parseArticle(html, page.title);
    this.currentIdx = page.idx;
    this.currentRevId = page.revId;
    this.hint = null;
    this.pending = null;
    this.pageSeq++;
  }

  #save(): void {
    if (!this.roundId || !this.hole || !this.article) return;
    saveActive({
      roundId: this.roundId,
      date: this.hole.date,
      ranked: this.ranked,
      practice: this.practice,
      page: { idx: this.currentIdx, title: this.article.title },
      toPin: this.toPin,
      toPinStack: [...this.#toPinStack],
      strokes: this.strokes,
      shotNo: this.shotNo,
      shots: $state.snapshot(this.shots),
      mulliganLeft: this.mulliganLeft,
    });
  }

  /** Explain a refused or failed action. If the round is already over, show its result instead. */
  async #refused(e: unknown): Promise<void> {
    if (e instanceof ApiError && e.code === 'round_done') {
      await this.finish().catch(() => (this.call = 'failed'));
      return;
    }
    if (e instanceof ApiError && (e.status === 401 || e.status === 403 || e.status === 404)) {
      // The server no longer knows this round (cookies cleared, or it expired).
      if (this.hole && e.code !== 'no_page') clearActive(this.hole.date);
    }
    this.call = e instanceof ApiError && DEAD_LINK.has(e.code) ? 'dead-link' : 'failed';
  }

  /** Warm the server-side cache for a link the player is hovering, so clicking it is a cache hit
   * (no cold Wikimedia fetch). Fire-and-forget and deduped; safe to call on every hover. */
  prefetch(title: string): void {
    if (this.screen !== 'play' || this.busy || this.#prefetched.has(title)) return;
    this.#prefetched.add(title);
    void api.page(title, this.date).catch(() => this.#prefetched.delete(title));
  }

  async playLink(title: string): Promise<void> {
    if (!this.roundId || this.busy || this.screen !== 'play') return;
    this.busy = true;
    this.pending = title;
    this.hint = null;
    try {
      const out = await api.shot(this.roundId, {
        shotNo: this.shotNo,
        fromIdx: this.currentIdx,
        linkTitle: title,
      });
      this.shots = [...this.shots, { lie: out.lie, title: out.page.title }];
      this.shotNo++;
      this.strokes = out.strokes;
      this.#toPinStack.push(this.toPin);
      this.toPin = out.toPin;
      this.lastLie = out.lie;
      this.call = out.lie;
      this.shotSeq++;
      if (out.done) {
        // Let the ball land before the result covers the course.
        await this.finish(FLIGHT_MS + 350);
      } else if (out.html) {
        this.#showPage(out.page, out.html);
        this.#save();
      }
    } catch (e) {
      await this.#refused(e);
    } finally {
      this.busy = false;
      this.pending = null;
    }
  }

  async mulligan(): Promise<void> {
    if (!this.roundId || this.busy || !this.mulliganLeft || this.shots.length === 0) return;
    this.busy = true;
    try {
      const out = await api.mulligan(this.roundId);
      this.shots = this.shots.slice(0, -1);
      this.shotNo = Math.max(1, this.shotNo - 1);
      this.mulliganLeft = false;
      this.strokes = out.strokes;
      this.#showPage(out.page, out.html);
      this.toPin = this.#toPinStack.pop() ?? this.maxDist;
      this.lastLie = null;
      this.call = 'mulligan';
      this.#save();
    } catch (e) {
      await this.#refused(e);
    } finally {
      this.busy = false;
    }
  }

  async caddie(): Promise<void> {
    if (!this.roundId || this.busy || !this.article) return;
    this.busy = true;
    try {
      const out = await api.caddie(this.roundId, this.article.allLinks.slice(0, 40));
      this.hint = out.hint;
      this.strokes = out.strokes;
      this.call = out.hint ? 'caddie' : 'caddie-none';
      if (out.done) await this.finish();
      else this.#save();
    } catch (e) {
      await this.#refused(e);
    } finally {
      this.busy = false;
    }
  }

  async finish(landing = 0): Promise<void> {
    if (!this.roundId || !this.hole) return;
    const [result] = await Promise.all([api.result(this.roundId), animationPause(landing)]);
    this.result = result;
    this.shots = (result.shots ?? []).map((s) => ({ lie: s.lie, title: s.toTitle }));
    clearActive(this.hole.date);
    this.canResume = false;
    if (!this.practice && this.ranked && result.done) {
      saveResult(toStored(this.hole.date, this.hole.holeNo, result));
      this.alreadyPlayed = true;
    }
    if (this.screen === 'play') this.screen = 'holed';
  }

  seeResult(): void {
    if (!this.hole) return;
    const saved = savedResult(this.hole.date);
    if (!saved) return;
    this.practice = false;
    this.shots = saved.shots;
    this.result = {
      done: true,
      holed: saved.holed,
      word: saved.word,
      strokes: saved.strokes,
      par: saved.par,
      seconds: saved.seconds,
      ranked: saved.ranked,
      shots: saved.shots.map((s) => ({ toTitle: s.title, lie: s.lie })),
      rarity: 'pending',
    };
    this.screen = 'holed';
  }

  backToTee(): void {
    this.screen = 'tee';
    this.view = 'home';
    if (location.hash) history.pushState(null, '', location.pathname + location.search);
    this.date = localDate();
    void this.init();
  }

  /** Follow the browser's Back and Forward buttons. The URL hash names the open screen. */
  syncFromUrl(): void {
    const name = location.hash.slice(1);
    if (this.screen !== 'tee' && name !== 'play') {
      this.screen = 'tee';
      this.date = localDate();
      void this.init();
    }
    this.view = VIEWS.find((v) => v === name) ?? 'home';
    if (this.screen === 'tee' && name === 'play') {
      history.replaceState(null, '', location.pathname + location.search);
    }
  }

  /** A tab left open overnight moves on to the new day's hole. */
  refreshDay(): void {
    if (this.screen !== 'tee' || this.view !== 'home' || this.busy) return;
    if (this.date === localDate()) return;
    this.date = localDate();
    void this.init();
  }

  // ---- navigation (Archive / Stats / Privacy) -------------------------------

  openView(v: View): void {
    this.view = v;
    history.pushState(null, '', `#${v}`);
    window.scrollTo(0, 0);
  }

  closeView(): void {
    this.view = 'home';
    history.pushState(null, '', location.pathname + location.search);
    window.scrollTo(0, 0);
  }

  /** Start a practice round on a past date from the Archive. Past dates are always practice. */
  async playDate(date: string): Promise<void> {
    this.view = 'home';
    this.date = date;
    await this.init();
    if (!this.hole) return;
    if (this.canResume) await this.resume();
    else await this.teeOff(true);
  }

  // ---- Stats data -----------------------------------------------------------

  /** Ranked finishes this week (Mon–Sun) and the average strokes over/under par, from local history. */
  stats(): { avgToPar: number | null; played: number; thisWeek: StoredResult[] } {
    const ranked = allResults().filter((r) => r.ranked && r.holed);
    const played = ranked.length;
    const avgToPar =
      played === 0 ? null : ranked.reduce((s, r) => s + (r.strokes - r.par), 0) / played;
    const monday = weekStart(localDate());
    const thisWeek = ranked
      .filter((r) => r.date >= monday)
      .sort((a, b) => a.date.localeCompare(b.date));
    return { avgToPar, played, thisWeek };
  }

  // ---- Backup code ----------------------------------------------------------

  async makeBackupCode(): Promise<string | null> {
    try {
      return (await api.backupCode()).code;
    } catch {
      return null;
    }
  }

  /** Restore progress from a backup code. Returns an error message, or null on success. */
  async restore(code: string): Promise<string | null> {
    const trimmed = code.trim();
    if (!trimmed) return 'Enter your backup code.';
    try {
      const me = await api.restore(trimmed);
      this.me = me;
      return null;
    } catch (e) {
      if (e instanceof ApiError && e.status === 429) return 'Too many tries. Wait a minute.';
      return 'That code did not match. Check it and try again.';
    }
  }

  /** Dev/screenshot helper (mock only): drive the game to a screen. */
  async autoplay(target: 'play' | 'holed'): Promise<void> {
    await this.init();
    await this.teeOff(false);
    if (target === 'holed') {
      for (const t of ['Nautilus', 'Jules_Verne', 'Science_fiction', 'Moon', 'Apollo_11']) {
        await this.playLink(t);
      }
    }
  }
}
