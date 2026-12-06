/**
 * Standard Japanese riichi fu table (ladder reference).
 * Wait: tanki/kanchan/penchan +2; ryanmen/shanpon 0.
 * Ron at 20 fu after round-up → 30 minimum (kui-pinfu).
 */
import {
  DRAGON_SCORING_TILES,
  isTerminalOrHonorScoringTile,
  SetKind,
  WaitType,
  windToScoringTile,
  type FuCalcContext,
  type FuScoringPolicy,
  type FullSet,
  type ScoringTile,
} from '@paifu/riichi-core';

export interface StandardRiichiFuScoringOptions {
  /** Fu for pair that is both seat and round wind (same honor). */
  readonly doubleWindPairFu: 2 | 4;
}

function pairFu(
  pair: ScoringTile,
  roundWind: ReturnType<typeof windToScoringTile>,
  seatWind: ReturnType<typeof windToScoringTile>,
  doubleWindPairFu: 2 | 4,
): number {
  let fu = 0;
  const isRound = pair === roundWind;
  const isSeat = pair === seatWind;
  if (DRAGON_SCORING_TILES.includes(pair)) fu += 2;
  if (isRound && isSeat) fu += doubleWindPairFu;
  else {
    if (isRound) fu += 2;
    if (isSeat) fu += 2;
  }
  return fu;
}

function meldFu(sets: readonly FullSet[]): number {
  let fu = 0;
  for (const set of sets) {
    if (set.kind === SetKind.Sequence) continue;
    const term = isTerminalOrHonorScoringTile(set.anchor);
    if (set.kind === SetKind.Kan) fu += set.open ? (term ? 16 : 8) : term ? 32 : 16;
    else fu += set.open ? (term ? 4 : 2) : term ? 8 : 4;
  }
  return fu;
}

function waitFu(wait: WaitType): number {
  if (wait === WaitType.Kanchan || wait === WaitType.Penchan || wait === WaitType.Tanki) {
    return 2;
  }
  return 0;
}

function isPinfuFuShapeImpl(ctx: FuCalcContext): boolean {
  if (!ctx.menzen) return false;
  if (!ctx.sets.every((set) => set.kind === SetKind.Sequence)) return false;
  if (ctx.wait !== WaitType.Ryanmen) return false;
  if (DRAGON_SCORING_TILES.includes(ctx.pair)) return false;
  const roundWind = windToScoringTile(ctx.hand.roundWind);
  const seatWind = windToScoringTile(ctx.hand.seatWind);
  if (ctx.pair === roundWind || ctx.pair === seatWind) return false;
  return true;
}

export function createStandardRiichiFuScoring(
  options: StandardRiichiFuScoringOptions,
): FuScoringPolicy {
  const { doubleWindPairFu } = options;
  return {
    isPinfuFuShape(ctx) {
      return isPinfuFuShapeImpl(ctx);
    },
    fuForChiitoitsu() {
      return 25;
    },
    fuForStandardHand(ctx) {
      if (isPinfuFuShapeImpl(ctx)) {
        return ctx.hand.isTsumo ? 20 : 30;
      }

      const roundWind = windToScoringTile(ctx.hand.roundWind);
      const seatWind = windToScoringTile(ctx.hand.seatWind);
      let fu = 20 + waitFu(ctx.wait) + pairFu(ctx.pair, roundWind, seatWind, doubleWindPairFu);
      fu += meldFu(ctx.sets);

      if (ctx.hand.isTsumo) fu += 2;
      else if (ctx.menzen) fu += 10;

      fu = Math.ceil(fu / 10) * 10;
      if (!ctx.hand.isTsumo && fu === 20) fu = 30;
      return fu;
    },
  };
}
