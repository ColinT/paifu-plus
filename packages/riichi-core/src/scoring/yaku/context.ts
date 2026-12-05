import { SetKind } from '../set-kind.js';
import type { FullSet, WinContext } from '../types.js';
import { expandedTiles } from './hand-view.js';
import type { ParsedHand } from './parsed-hand.js';

export interface YakuCheckContext {
  readonly parsed: ParsedHand;
  readonly win: WinContext;
  readonly menzen: boolean;
  readonly tiles: readonly number[];
  readonly sequences: readonly FullSet[];
  readonly triplets: readonly FullSet[];
  readonly open: boolean;
}

export function buildYakuCheckContext(
  parsed: ParsedHand,
  win: WinContext,
  menzen: boolean,
): YakuCheckContext {
  const sequences = parsed.sets.filter((set) => set.kind === SetKind.Sequence);
  const triplets = parsed.sets.filter((set) => set.kind !== SetKind.Sequence);
  return {
    parsed,
    win,
    menzen,
    tiles: expandedTiles(parsed),
    sequences,
    triplets,
    open: win.melds.length > 0,
  };
}
