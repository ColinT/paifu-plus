import {
  defaultChiitoitsuMode,
  DRAGON_SCORING_TILES,
  GREEN_SCORING_TILE_SET,
  isChiitoitsu,
  isChankanWin,
  isDoubleRiichi,
  isHaitei,
  isHonorScoringTile,
  isHoutei,
  isRinshanWin,
  isSuitedScoringTile,
  isTerminalOrHonorScoringTile,
  isTerminalScoringTile,
  loserPlayer,
  loserProvesAllDiscardsWouldDealIn,
  emptyScoringTileCounts,
  incrementScoringTileCount,
  scoringTileToWind,
  SetKind,
  TileIdentity,
  WaitType,
  windToScoringTile,
  WIND_SCORING_TILES,
  winnerPlayer,
  type ConditionalYakuDetector,
  type FullSet,
  type ScoringTile,
  type YakuCheckContext,
  type YakuDetector,
  type ConditionalYakuContext,
  type WinMatchRon,
} from '@paifu/riichi-core';
import { Yaku } from '@paifu/game-protocol';
import { LadderDetectorId } from './ladder-yaku-detector-ids.js';

function dragonTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => DRAGON_SCORING_TILES.includes(triplet.anchor)).length;
}

function windTripletCount(triplets: readonly FullSet[]): number {
  return triplets.filter((triplet) => WIND_SCORING_TILES.includes(triplet.anchor)).length;
}

function hasTripletAnchor(triplets: readonly FullSet[], anchor: ScoringTile): boolean {
  return triplets.some((triplet) => triplet.anchor === anchor);
}

function sequenceAnchorCounts(
  sequences: readonly { anchor: ScoringTile }[],
): Map<ScoringTile, number> {
  const seqCounts = new Map<ScoringTile, number>();
  for (const seq of sequences) {
    seqCounts.set(seq.anchor, (seqCounts.get(seq.anchor) ?? 0) + 1);
  }
  return seqCounts;
}

function tilesInSet(set: FullSet, ctx: YakuCheckContext): ScoringTile[] {
  if (set.kind === SetKind.Sequence) {
    const sequence = ctx.shape.sequenceFromAnchor(set.anchor);
    return sequence ? [...sequence] : [set.anchor];
  }
  return [set.anchor];
}

function chantaLikeMatch(ctx: YakuCheckContext, allowHonor: boolean): boolean {
  const { parsed, sequences, tiles, shape } = ctx;
  const groups: ScoringTile[][] = [[parsed.pair]];
  for (const set of parsed.sets) groups.push(tilesInSet(set, ctx));
  const everyHasTermOrHonor = groups.every((group) => group.some(isTerminalOrHonorScoringTile));
  const anyHonor = tiles.some(isHonorScoringTile);
  const anySeq = sequences.length > 0;
  if (!everyHasTermOrHonor || !anySeq || tiles.every(isTerminalOrHonorScoringTile)) {
    return false;
  }
  if (allowHonor) return anyHonor;
  return !anyHonor;
}

function withMatch(
  conditionalContext: ConditionalYakuContext,
  fromMatch: (match: NonNullable<ConditionalYakuContext['match']>) => boolean,
  fromWinFlags: () => boolean,
): boolean {
  return conditionalContext.match ? fromMatch(conditionalContext.match) : fromWinFlags();
}

export interface OpenRiichiDealInYakumanRule {
  readonly enabled: boolean;
  readonly allowProofDefense: boolean;
}

export function openRiichiDealInYakumanMatches(
  match: WinMatchRon,
  rule: OpenRiichiDealInYakumanRule,
): boolean {
  if (!rule.enabled) return false;
  if (!winnerPlayer(match).openRiichi) return false;
  const loser = loserPlayer(match);
  if (loser.riichi) return false;
  if (rule.allowProofDefense && loserProvesAllDiscardsWouldDealIn(match, match.winner)) {
    return false;
  }
  return true;
}

const yakuhaiHaku: YakuDetector = {
  id: LadderDetectorId.YakuhaiHaku,
  yaku: Yaku.DragonTriplet,
  matches({ triplets }) {
    return hasTripletAnchor(triplets, TileIdentity.Haku);
  },
};

const yakuhaiHatsu: YakuDetector = {
  id: LadderDetectorId.YakuhaiHatsu,
  yaku: Yaku.DragonTriplet,
  matches({ triplets }) {
    return hasTripletAnchor(triplets, TileIdentity.Hatsu);
  },
};

const yakuhaiChun: YakuDetector = {
  id: LadderDetectorId.YakuhaiChun,
  yaku: Yaku.DragonTriplet,
  matches({ triplets }) {
    return hasTripletAnchor(triplets, TileIdentity.Chun);
  },
};

const yakuhaiSeatWind: YakuDetector = {
  id: LadderDetectorId.YakuhaiSeatWind,
  yaku: Yaku.SeatWind,
  matches({ triplets, win }) {
    return hasTripletAnchor(triplets, windToScoringTile(win.seatWind));
  },
};

const yakuhaiRoundWind: YakuDetector = {
  id: LadderDetectorId.YakuhaiRoundWind,
  yaku: Yaku.PrevalentWind,
  matches({ triplets, win }) {
    return hasTripletAnchor(triplets, windToScoringTile(win.roundWind));
  },
};

const littleThreeDragons: YakuDetector = {
  id: LadderDetectorId.LittleThreeDragons,
  yaku: Yaku.LittleThreeDragons,
  matches({ parsed, triplets }) {
    return dragonTripletCount(triplets) === 2 && DRAGON_SCORING_TILES.includes(parsed.pair);
  },
};

const tanyao: YakuDetector = {
  id: LadderDetectorId.Tanyao,
  yaku: Yaku.AllSimples,
  matches({ tiles, open, win }) {
    if (!tiles.every((tile) => !isTerminalOrHonorScoringTile(tile))) return false;
    if (open && win.rules.kuitan === false) return false;
    return true;
  },
};

const pinfu: YakuDetector = {
  id: LadderDetectorId.Pinfu,
  yaku: Yaku.Pinfu,
  matches({ parsed, sequences, menzen, win }) {
    if (!menzen || sequences.length !== 4 || parsed.waitType !== WaitType.Ryanmen) return false;
    const pairYakuhai =
      DRAGON_SCORING_TILES.includes(parsed.pair) ||
      parsed.pair === windToScoringTile(win.roundWind) ||
      parsed.pair === windToScoringTile(win.seatWind);
    return !pairYakuhai;
  },
};

const ryanpeikou: YakuDetector = {
  id: LadderDetectorId.Ryanpeikou,
  yaku: Yaku.Ryanpeikou,
  matches({ sequences, menzen }) {
    if (!menzen) return false;
    const pairsOfSeq = [...sequenceAnchorCounts(sequences).values()].filter(
      (count) => count >= 2,
    ).length;
    return pairsOfSeq === 2;
  },
};

const iipeikou: YakuDetector = {
  id: LadderDetectorId.Iipeikou,
  yaku: Yaku.Iipeikou,
  matches({ sequences, menzen }) {
    if (!menzen) return false;
    const pairsOfSeq = [...sequenceAnchorCounts(sequences).values()].filter(
      (count) => count >= 2,
    ).length;
    return pairsOfSeq === 1;
  },
};

const toitoi: YakuDetector = {
  id: LadderDetectorId.Toitoi,
  yaku: Yaku.AllTriplets,
  matches({ triplets }) {
    return triplets.length === 4;
  },
};

const sevenPairs: YakuDetector = {
  id: LadderDetectorId.SevenPairs,
  yaku: Yaku.SevenPairs,
  matches({ tiles, win }) {
    if (win.melds.length > 0) return false;
    const counts = emptyScoringTileCounts();
    for (const tile of tiles) incrementScoringTileCount(counts, tile);
    const mode = win.rules.chiitoitsuMode ?? defaultChiitoitsuMode();
    return isChiitoitsu(counts, mode);
  },
};

const sanshokuSequences: YakuDetector = {
  id: LadderDetectorId.SanshokuSequences,
  yaku: Yaku.MixedTripleSequence,
  matches({ sequences, shape }) {
    return shape.hasSanshokuSequences(sequences);
  },
};

const sanshokuTriplets: YakuDetector = {
  id: LadderDetectorId.SanshokuTriplets,
  yaku: Yaku.TripleTriplets,
  matches({ triplets, shape }) {
    return shape.hasSanshokuTriplets(triplets);
  },
};

const ittsuu: YakuDetector = {
  id: LadderDetectorId.Ittsuu,
  yaku: Yaku.Straight,
  matches({ sequences, shape }) {
    return shape.hasIttsuu(sequences);
  },
};

const sanankou: YakuDetector = {
  id: LadderDetectorId.Sanankou,
  yaku: Yaku.ThreeConcealedTriplets,
  matches({ triplets }) {
    return triplets.filter((triplet) => !triplet.open).length === 3;
  },
};

const sankantsu: YakuDetector = {
  id: LadderDetectorId.Sankantsu,
  yaku: Yaku.ThreeQuads,
  matches({ parsed }) {
    return parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 3;
  },
};

const honroutou: YakuDetector = {
  id: LadderDetectorId.Honroutou,
  yaku: Yaku.AllTerminalsAndHonors,
  matches({ tiles, triplets }) {
    return tiles.every(isTerminalOrHonorScoringTile) && triplets.length === 4;
  },
};

const chanta: YakuDetector = {
  id: LadderDetectorId.Chanta,
  yaku: Yaku.Chanta,
  matches(ctx) {
    return chantaLikeMatch(ctx, true);
  },
};

const junchan: YakuDetector = {
  id: LadderDetectorId.Junchan,
  yaku: Yaku.Junchan,
  matches(ctx) {
    return chantaLikeMatch(ctx, false);
  },
};

const halfFlush: YakuDetector = {
  id: LadderDetectorId.HalfFlush,
  yaku: Yaku.HalfFlush,
  matches({ tiles, shape }) {
    const suits = new Set(
      tiles
        .filter((tile) => shape.isSuited(tile))
        .map((tile) => shape.suitedGroup(tile))
        .filter((group): group is string => group !== null),
    );
    if (suits.size !== 1) return false;
    return tiles.some(isHonorScoringTile);
  },
};

const fullFlush: YakuDetector = {
  id: LadderDetectorId.FullFlush,
  yaku: Yaku.FullFlush,
  matches({ tiles, shape }) {
    const suits = new Set(
      tiles
        .filter((tile) => shape.isSuited(tile))
        .map((tile) => shape.suitedGroup(tile))
        .filter((group): group is string => group !== null),
    );
    if (suits.size !== 1) return false;
    return !tiles.some(isHonorScoringTile);
  },
};

const suuankou: YakuDetector = {
  id: LadderDetectorId.Suuankou,
  yaku: Yaku.FourConcealedTriplets,
  matches({ triplets }) {
    const concealed = triplets.filter((triplet) => !triplet.open);
    return triplets.length === 4 && concealed.length === 4;
  },
};

const daisangen: YakuDetector = {
  id: LadderDetectorId.Daisangen,
  yaku: Yaku.BigThreeDragons,
  matches({ triplets }) {
    return dragonTripletCount(triplets) === 3;
  },
};

const bigFourWinds: YakuDetector = {
  id: LadderDetectorId.BigFourWinds,
  yaku: Yaku.BigFourWinds,
  matches({ triplets }) {
    return windTripletCount(triplets) === 4;
  },
};

const littleFourWinds: YakuDetector = {
  id: LadderDetectorId.LittleFourWinds,
  yaku: Yaku.LittleFourWinds,
  matches({ parsed, triplets }) {
    return windTripletCount(triplets) === 3 && scoringTileToWind(parsed.pair) !== null;
  },
};

const tsuuiisou: YakuDetector = {
  id: LadderDetectorId.Tsuuiisou,
  yaku: Yaku.AllHonors,
  matches({ tiles }) {
    return tiles.every(isHonorScoringTile);
  },
};

const chinroutou: YakuDetector = {
  id: LadderDetectorId.Chinroutou,
  yaku: Yaku.AllTerminals,
  matches({ tiles }) {
    return tiles.every((tile) => isSuitedScoringTile(tile) && isTerminalScoringTile(tile));
  },
};

const ryuuiisou: YakuDetector = {
  id: LadderDetectorId.Ryuuiisou,
  yaku: Yaku.AllGreen,
  matches({ tiles }) {
    return tiles.every((tile) => GREEN_SCORING_TILE_SET.has(tile));
  },
};

const chuuren: YakuDetector = {
  id: LadderDetectorId.Chuuren,
  yaku: Yaku.NineGates,
  matches({ tiles, menzen, shape }) {
    return menzen && shape.isChuurenPoutou(tiles);
  },
};

const suukantsu: YakuDetector = {
  id: LadderDetectorId.Suukantsu,
  yaku: Yaku.FourQuads,
  matches({ parsed }) {
    return parsed.sets.filter((set) => set.kind === SetKind.Kan).length === 4;
  },
};

export const ladderStandardDetectors: readonly YakuDetector[] = [
  tanyao,
  yakuhaiHaku,
  yakuhaiHatsu,
  yakuhaiChun,
  yakuhaiSeatWind,
  yakuhaiRoundWind,
  littleThreeDragons,
  pinfu,
  ryanpeikou,
  iipeikou,
  toitoi,
  sevenPairs,
  sanshokuSequences,
  sanshokuTriplets,
  ittsuu,
  sanankou,
  sankantsu,
  honroutou,
  chanta,
  junchan,
  halfFlush,
  fullFlush,
];

export const ladderYakumanDetectors: readonly YakuDetector[] = [
  suuankou,
  daisangen,
  bigFourWinds,
  littleFourWinds,
  tsuuiisou,
  chinroutou,
  ryuuiisou,
  chuuren,
  suukantsu,
];

export const ladderChiitoitsuDetectors: readonly YakuDetector[] = [
  sevenPairs,
  tanyao,
  halfFlush,
  fullFlush,
];

const conditionalRiichi: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalRiichi,
  yaku: Yaku.Riichi,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => {
        const player = winnerPlayer(match);
        return Boolean(player.riichi && !player.openRiichi && !isDoubleRiichi(match));
      },
      () => Boolean(winContext.riichi && !winContext.doubleRiichi),
    );
  },
};

const conditionalDoubleRiichi: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalDoubleRiichi,
  yaku: Yaku.DoubleRiichi,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => isDoubleRiichi(match),
      () => Boolean(winContext.doubleRiichi),
    );
  },
};

const conditionalIppatsu: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalIppatsu,
  yaku: Yaku.Ippatsu,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => winnerPlayer(match).ippatsu,
      () => Boolean(winContext.ippatsu),
    );
  },
};

const conditionalClosedTsumo: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalClosedTsumo,
  yaku: Yaku.ClosedTsumo,
  matches({ winContext, yakuCheckContext }) {
    return yakuCheckContext.menzen && winContext.isTsumo;
  },
};

const conditionalHaitei: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalHaitei,
  yaku: Yaku.Haitei,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => isHaitei(match, winContext.isTsumo) && winContext.isTsumo,
      () => Boolean(winContext.haitei && winContext.isTsumo),
    );
  },
};

const conditionalHoutei: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalHoutei,
  yaku: Yaku.Houtei,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => isHoutei(match, winContext.isTsumo) && !winContext.isTsumo,
      () =>
        Boolean(
          (winContext.houtei && !winContext.isTsumo) || (winContext.haitei && !winContext.isTsumo),
        ),
    );
  },
};

const conditionalRinshan: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalRinshan,
  yaku: Yaku.Rinshan,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => isRinshanWin(match),
      () => Boolean(winContext.rinshan),
    );
  },
};

const conditionalChankan: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalChankan,
  yaku: Yaku.Chankan,
  matches(conditionalContext) {
    const { winContext } = conditionalContext;
    return withMatch(
      conditionalContext,
      (match) => isChankanWin(match, winContext.isTsumo),
      () => Boolean(winContext.chankan),
    );
  },
};

export const conditionalOpenRiichi: ConditionalYakuDetector = {
  id: LadderDetectorId.ConditionalOpenRiichi,
  yaku: Yaku.OpenRiichi,
  matches(conditionalContext) {
    if (!conditionalContext.match) return false;
    return winnerPlayer(conditionalContext.match).openRiichi;
  },
};

export function openRiichiDealInYakumanDetector(
  rule: OpenRiichiDealInYakumanRule,
): ConditionalYakuDetector {
  return {
    id: LadderDetectorId.ConditionalOpenRiichiDealIn,
    yaku: Yaku.OpenRiichiDealIn,
    matches(conditionalContext) {
      const { match } = conditionalContext;
      if (!match || match.kind !== 'ron') return false;
      return openRiichiDealInYakumanMatches(match, rule);
    },
  };
}

export const ladderConditionalDetectors: readonly ConditionalYakuDetector[] = [
  conditionalRiichi,
  conditionalDoubleRiichi,
  conditionalIppatsu,
  conditionalClosedTsumo,
  conditionalHaitei,
  conditionalHoutei,
  conditionalRinshan,
  conditionalChankan,
  conditionalOpenRiichi,
];

const YAKUHAI_DRAGON_IDS = new Set<string>([
  LadderDetectorId.YakuhaiHaku,
  LadderDetectorId.YakuhaiHatsu,
  LadderDetectorId.YakuhaiChun,
]);

export function isYakuhaiDragonDetectorId(id: string): boolean {
  return YAKUHAI_DRAGON_IDS.has(id);
}

export function windsAreDoubleYakuhai(win: YakuCheckContext['win']): boolean {
  return win.seatWind === win.roundWind;
}
