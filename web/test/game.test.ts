import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError } from '../src/lib/errors';
import { mockApi } from '../src/lib/mock';
import { activeRound } from '../src/lib/store';

vi.mock('../src/lib/api', async () => ({
  api: { ...(await import('../src/lib/mock')).mockApi },
  ApiError: (await import('../src/lib/errors')).ApiError,
}));
vi.mock('../src/lib/motion', () => ({
  FLIGHT_MS: 0,
  animationPause: () => Promise.resolve(),
  reducedMotion: () => true,
}));

const { api } = await import('../src/lib/api');
const { Game } = await import('../src/lib/game.svelte');

async function started() {
  const game = new Game();
  await game.init();
  await game.teeOff();
  return game;
}

describe('game flow', () => {
  beforeEach(() => {
    localStorage.clear();
    history.replaceState(null, '', '/');
    Object.assign(api, mockApi);
  });

  it('resumes a round after a refresh, then scores it as one ranked round', async () => {
    const before = await started();
    await before.playLink('Nautilus');
    await before.playLink('Cephalopod');

    const after = new Game();
    await after.init();
    expect(after.canResume).toBe(true);
    await after.resume();
    expect(after.article?.title).toBe('Cephalopod');
    expect(after.strokes).toBe(2);
    expect(after.ranked).toBe(true);

    await after.mulligan();
    expect(after.article?.title).toBe('Nautilus');
    expect(after.toPin).toBe(4);
    for (const t of ['Jules_Verne', 'Science_fiction', 'Moon', 'Apollo_11']) {
      await after.playLink(t);
    }
    expect(after.screen).toBe('holed');
    expect(after.alreadyPlayed).toBe(true);
    expect(after.result?.strokes).toBe(5);
    expect(activeRound(after.date)).toBeNull();
  });

  it('says so when a link is dead, and charges nothing', async () => {
    const game = await started();
    api.shot = () => Promise.reject(new ApiError('unknown_link', 422));
    await game.playLink('Nowhere');
    expect(game.call).toBe('dead-link');
    expect(game.strokes).toBe(0);
    expect(game.busy).toBe(false);
  });

  it('tells a lost connection apart from a dead link', async () => {
    const game = await started();
    api.shot = () => Promise.reject(new TypeError('Failed to fetch'));
    await game.playLink('Nautilus');
    expect(game.call).toBe('failed');
  });

  it('reports a day with no hole separately from a load failure', async () => {
    const game = new Game();
    api.hole = () => Promise.reject(new ApiError('no_hole', 404));
    await game.init();
    expect(game.noHole).toBe(true);
    expect(game.error).toBeNull();
  });

  it('returns to the tee on browser Back, keeping the round', async () => {
    const game = await started();
    history.replaceState(null, '', '/');
    game.syncFromUrl();
    expect(game.screen).toBe('tee');
    await vi.waitFor(() => expect(game.canResume).toBe(true));
  });
});
