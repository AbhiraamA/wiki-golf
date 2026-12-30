/** Browser-local persistence: today's result and recent history. Works with storage disabled. */

import type { RoundResult } from './api';

const KEY = 'wikigolf-v1';

export interface Saved {
  results: Record<string, StoredResult>; // keyed by hole date
}

export interface StoredResult {
  holeNo: number;
  date: string;
  word: string;
  holed: boolean;
  strokes: number;
  par: number;
  seconds: number;
  ranked: boolean;
  shots: { lie: import('@wiki-golf/shared').Lie; title: string }[];
}

function read(): Saved {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) return JSON.parse(raw) as Saved;
  } catch {
    /* storage unavailable */
  }
  return { results: {} };
}

function write(data: Saved): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable: the server remains the source of truth */
  }
}

export function savedResult(date: string): StoredResult | null {
  return read().results[date] ?? null;
}

/** All stored results, most recent date first. */
export function allResults(): StoredResult[] {
  return Object.values(read().results).sort((a, b) => b.date.localeCompare(a.date));
}

export function saveResult(r: StoredResult): void {
  const data = read();
  data.results[r.date] = r;
  write(data);
}

export function toStored(date: string, holeNo: number, result: RoundResult): StoredResult {
  return {
    holeNo,
    date,
    word: result.word ?? '',
    holed: result.holed ?? false,
    strokes: result.strokes ?? 0,
    par: result.par ?? 0,
    seconds: result.seconds ?? 0,
    ranked: result.ranked ?? false,
    shots: (result.shots ?? []).map((sh) => ({ lie: sh.lie, title: sh.toTitle })),
  };
}

// ---- Rounds in progress -----------------------------------------------------

const ACTIVE_KEY = 'wikigolf-active-v1';

/** What the browser needs to pick a round back up after a refresh. The page itself is refetched. */
export interface ActiveRound {
  roundId: string;
  date: string;
  ranked: boolean;
  practice: boolean;
  page: { idx: number; title: string };
  toPin: number;
  toPinStack: number[];
  strokes: number;
  shotNo: number;
  shots: { lie: import('@wiki-golf/shared').Lie; title: string }[];
  mulliganLeft: boolean;
}

function readActive(): Record<string, ActiveRound> {
  try {
    const raw = localStorage.getItem(ACTIVE_KEY);
    if (raw) return JSON.parse(raw) as Record<string, ActiveRound>;
  } catch {
    /* storage unavailable */
  }
  return {};
}

function writeActive(all: Record<string, ActiveRound>): void {
  try {
    localStorage.setItem(ACTIVE_KEY, JSON.stringify(all));
  } catch {
    /* storage unavailable: a refresh loses the round, as before */
  }
}

export function activeRound(date: string): ActiveRound | null {
  return readActive()[date] ?? null;
}

/** Save a round in progress. Only the most recent few hole dates are kept. */
export function saveActive(r: ActiveRound): void {
  const all = { ...readActive(), [r.date]: r };
  const keep = Object.keys(all).sort().reverse().slice(0, 10);
  if (!keep.includes(r.date)) keep.push(r.date);
  writeActive(Object.fromEntries(keep.flatMap((d) => (all[d] ? [[d, all[d]]] : []))));
}

export function clearActive(date: string): void {
  const { [date]: _gone, ...rest } = readActive();
  writeActive(rest);
}
