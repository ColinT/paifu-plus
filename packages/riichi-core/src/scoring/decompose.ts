/** Decompose a hand into set partitions; detect complete hands and tenpai. */

import {
  ChiitoitsuMode,
  isChiitoitsu,
  type ChiitoitsuModeId,
  defaultChiitoitsuMode,
} from './chiitoitsu.js';
import { canSequence } from './hand.js';
import { SetKind } from './set-kind.js';

export {
  ChiitoitsuMode,
  type ChiitoitsuModeId,
  defaultChiitoitsuMode,
  isChiitoitsu,
} from './chiitoitsu.js';

export { SetKind } from './set-kind.js';

export interface HandSet {
  readonly kind: SetKind.Sequence | SetKind.Triplet;
  /** Lowest tile 34-index in the group. */
  readonly start: number;
}

export interface Decomposition {
  readonly sets: readonly HandSet[];
  /** 34-index of the pair. */
  readonly pair: number;
}

/** All ways to split the concealed counts (which must total 3*setsNeeded + 2) into
 *  `setsNeeded` sets + one pair. Returns [] if impossible. */
export function decompose(counts: number[], setsNeeded: number): Decomposition[] {
  const results: Decomposition[] = [];
  const workingCounts = counts.slice();
  for (let pairIndex = 0; pairIndex < 34; pairIndex++) {
    if (workingCounts[pairIndex] >= 2) {
      workingCounts[pairIndex] -= 2;
      for (const sets of extractSets(workingCounts, setsNeeded)) {
        results.push({ sets, pair: pairIndex });
      }
      workingCounts[pairIndex] += 2;
    }
  }
  return results;
}

/** All ways to extract exactly `need` sets (sequence / triplet) from counts. */
function extractSets(workingCounts: number[], need: number): HandSet[][] {
  if (need === 0) return workingCounts.every((value) => value === 0) ? [[]] : [];
  let tileIndex = 0;
  while (tileIndex < 34 && workingCounts[tileIndex] === 0) tileIndex++;
  if (tileIndex === 34) return [];
  const out: HandSet[][] = [];

  if (workingCounts[tileIndex] >= 3) {
    workingCounts[tileIndex] -= 3;
    for (const rest of extractSets(workingCounts, need - 1)) {
      out.push([{ kind: SetKind.Triplet, start: tileIndex }, ...rest]);
    }
    workingCounts[tileIndex] += 3;
  }
  if (
    canSequence(tileIndex) &&
    workingCounts[tileIndex + 1] > 0 &&
    workingCounts[tileIndex + 2] > 0
  ) {
    workingCounts[tileIndex]--;
    workingCounts[tileIndex + 1]--;
    workingCounts[tileIndex + 2]--;
    for (const rest of extractSets(workingCounts, need - 1)) {
      out.push([{ kind: SetKind.Sequence, start: tileIndex }, ...rest]);
    }
    workingCounts[tileIndex]++;
    workingCounts[tileIndex + 1]++;
    workingCounts[tileIndex + 2]++;
  }
  return out;
}

const KOKUSHI_INDICES = [0, 8, 9, 17, 18, 26, 27, 28, 29, 30, 31, 32, 33];

/** Thirteen orphans (kokushi musou), concealed 14 tiles. */
export function kokushiInfo(counts: number[]): { ok: boolean; thirteenWait: boolean } {
  let total = 0;
  let hasPair = false;
  for (let tileIndex = 0; tileIndex < 34; tileIndex++) {
    if (!KOKUSHI_INDICES.includes(tileIndex)) {
      if (counts[tileIndex] > 0) return { ok: false, thirteenWait: false };
      continue;
    }
    if (counts[tileIndex] === 0) return { ok: false, thirteenWait: false };
    if (counts[tileIndex] === 2) hasPair = true;
    if (counts[tileIndex] > 2) return { ok: false, thirteenWait: false };
    total += counts[tileIndex];
  }
  return { ok: total === 14 && hasPair, thirteenWait: false };
}

/** Is a 14-tile concealed hand (no melds) a complete winning shape? */
export function isCompleteConcealed(
  counts: number[],
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  if (isChiitoitsu(counts, chiitoitsuMode)) return true;
  if (kokushiInfo(counts).ok) return true;
  return decompose(counts, 4).length > 0;
}

/** Is a hand (concealed counts, with `meldCount` declared melds) complete? */
export function isComplete(
  counts: number[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  const setsNeeded = 4 - meldCount;
  if (meldCount === 0) {
    if (isChiitoitsu(counts, chiitoitsuMode) || kokushiInfo(counts).ok) return true;
  }
  return decompose(counts, setsNeeded).length > 0;
}

/** Waiting tiles (34-indices) for a tenpai hand; empty if not tenpai. */
export function waits(
  counts: number[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): number[] {
  const waitIndices: number[] = [];
  for (let tileIndex = 0; tileIndex < 34; tileIndex++) {
    if (chiitoitsuMode === ChiitoitsuMode.Standard && counts[tileIndex] >= 4) continue;
    counts[tileIndex]++;
    if (isComplete(counts, meldCount, chiitoitsuMode)) waitIndices.push(tileIndex);
    counts[tileIndex]--;
  }
  return waitIndices;
}

export function isTenpai(
  counts: number[],
  meldCount: number,
  chiitoitsuMode: ChiitoitsuModeId = defaultChiitoitsuMode(),
): boolean {
  return waits(counts, meldCount, chiitoitsuMode).length > 0;
}
