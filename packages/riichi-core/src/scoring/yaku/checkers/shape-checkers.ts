import { defaultChiitoitsuMode, isChiitoitsu } from '../../chiitoitsu.js';
import { WaitType } from '../../wait-type.js';
import {
  DRAGON_SCORING_TILES,
  emptyScoringTileCounts,
  incrementScoringTileCount,
  type ScoringTile,
  windToScoringTile,
} from '../../scoring-tile.js';
import { Yaku } from '@paifu/game-protocol';
import type { YakuChecker } from '../yaku-checker.js';

export const pinfuChecker: YakuChecker = {
  yaku: Yaku.Pinfu,
  matchCount({ parsed, sequences, menzen, win }) {
    if (!menzen || sequences.length !== 4 || parsed.waitType !== WaitType.Ryanmen) return 0;
    const pairYakuhai =
      DRAGON_SCORING_TILES.includes(parsed.pair) ||
      parsed.pair === windToScoringTile(win.roundWind) ||
      parsed.pair === windToScoringTile(win.seatWind);
    return pairYakuhai ? 0 : 1;
  },
};

function sequenceAnchorCounts(
  sequences: readonly { anchor: ScoringTile }[],
): Map<ScoringTile, number> {
  const seqCounts = new Map<ScoringTile, number>();
  for (const seq of sequences) {
    seqCounts.set(seq.anchor, (seqCounts.get(seq.anchor) ?? 0) + 1);
  }
  return seqCounts;
}

export const ryanpeikouChecker: YakuChecker = {
  yaku: Yaku.Ryanpeikou,
  matchCount({ sequences, menzen }) {
    if (!menzen) return 0;
    const pairsOfSeq = [...sequenceAnchorCounts(sequences).values()].filter(
      (count) => count >= 2,
    ).length;
    return pairsOfSeq === 2 ? 1 : 0;
  },
};

export const iipeikouChecker: YakuChecker = {
  yaku: Yaku.Iipeikou,
  matchCount({ sequences, menzen }) {
    if (!menzen) return 0;
    const pairsOfSeq = [...sequenceAnchorCounts(sequences).values()].filter(
      (count) => count >= 2,
    ).length;
    return pairsOfSeq === 1 ? 1 : 0;
  },
};

export const toitoiChecker: YakuChecker = {
  yaku: Yaku.AllTriplets,
  matchCount({ triplets }) {
    return triplets.length === 4 ? 1 : 0;
  },
};

export const sevenPairsChecker: YakuChecker = {
  yaku: Yaku.SevenPairs,
  matchCount({ tiles, win }) {
    if (win.melds.length > 0) return 0;
    const counts = emptyScoringTileCounts();
    for (const tile of tiles) incrementScoringTileCount(counts, tile);
    const mode = win.rules.chiitoitsuMode ?? defaultChiitoitsuMode();
    return isChiitoitsu(counts, mode) ? 1 : 0;
  },
};

export const shapeCheckers: readonly YakuChecker[] = [
  pinfuChecker,
  ryanpeikouChecker,
  iipeikouChecker,
  toitoiChecker,
  sevenPairsChecker,
];
