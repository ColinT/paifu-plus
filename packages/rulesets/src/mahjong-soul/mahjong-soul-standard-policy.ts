import {
  GameActionKind,
  agariDeltas,
  buildRiichiTileset,
  evaluateWin,
  isLegalWin,
  ryuukyokuDeltas,
  tile,
  waitingTiles,
  type HandEndSummary,
  type KyokuState,
  type LegalAction,
  type PlayerAction,
  type RiichiRulesetPolicy,
  type Rules,
  type SeatIndex,
  type TileCode,
} from '@paifu/riichi-core';
import { ExhaustiveDrawDeclarationMode, HandEndKind } from '@paifu/game-protocol';
import { RulesetId } from '../ruleset-id.js';
import { mahjongSoulYakuScoring } from './mahjong-soul-yaku-scoring.js';

function seededRandom(seed: string): () => number {
  let hash = 2166136261 >>> 0;
  for (let charIndex = 0; charIndex < seed.length; charIndex++) {
    hash ^= seed.charCodeAt(charIndex);
    hash = Math.imul(hash, 16777619);
  }
  return () => {
    hash += 0x6d2b79f5;
    let mixed = Math.imul(hash ^ (hash >>> 15), 1 | hash);
    mixed ^= mixed + Math.imul(mixed ^ (mixed >>> 7), 61 | mixed);
    return ((mixed ^ (mixed >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mahjong Soul four-player East-round standard rules (server authoritative).
 * Yaku/han/fu via PaifuPlus scorer in @paifu/riichi-core.
 */
export class MahjongSoulStandardPolicy implements RiichiRulesetPolicy {
  readonly id = RulesetId.MahjongSoulStandard;
  readonly displayName = 'Mahjong Soul (standard 4p East)';
  readonly startingScore = 25000;
  readonly redFiveTiles = [tile('m', 5, true), tile('p', 5, true), tile('s', 5, true)] as const;
  readonly exhaustiveDrawDeclarationMode = ExhaustiveDrawDeclarationMode.Automatic;

  scoringRules(): Rules {
    return {
      aka: 1,
      kuitan: false,
      kiriageMangan: true,
      doubleWindPairFu: true,
    };
  }

  yakuScoring() {
    return mahjongSoulYakuScoring;
  }

  createSeededRandom(seed: string): () => number {
    return seededRandom(seed);
  }

  buildTileset(): readonly TileCode[] {
    return buildRiichiTileset(this.redFiveTiles);
  }

  refineLegalActions(_state: KyokuState, _seat: SeatIndex, actions: LegalAction[]): LegalAction[] {
    return actions;
  }

  validateAction(state: KyokuState, seat: SeatIndex, action: PlayerAction): string | null {
    const player = state.players[seat];
    const rules = this.scoringRules();
    const yakuScoring = this.yakuScoring();
    if (action.kind === GameActionKind.Riichi) {
      if (!player.menzen) return 'open hand cannot declare riichi';
      if (player.riichi) return 'already in riichi';
      if (!isTenpaiAfterDiscard(player, action.tile)) return 'not tenpai after riichi discard';
    }
    if (action.kind === GameActionKind.Tsumo) {
      const winTile = player.concealed[player.concealed.length - 1];
      if (winTile === undefined || !isLegalWin(state, seat, true, winTile, rules, yakuScoring)) {
        return 'no valid tsumo';
      }
    }
    if (action.kind === GameActionKind.Ron) {
      const called = state.lastDiscard?.tile;
      if (called === undefined || !isLegalWin(state, seat, false, called, rules, yakuScoring)) {
        return 'no valid ron';
      }
    }
    return null;
  }

  scoreWin(
    state: KyokuState,
    winner: SeatIndex,
    kind: HandEndKind.Tsumo | HandEndKind.Ron,
    loser: SeatIndex | null,
    winningTile: TileCode,
  ): HandEndSummary {
    const rules = this.scoringRules();
    const yakuScoring = this.yakuScoring();
    const isTsumo = kind === HandEndKind.Tsumo;
    const scored = evaluateWin(state, winner, isTsumo, winningTile, rules, yakuScoring);
    if (!scored.valid) {
      throw new Error('scoreWin called without a valid yaku hand');
    }
    const from = isTsumo ? winner : loser!;
    const { deltas } = agariDeltas({
      winner,
      from,
      dealerSeat: state.dealerSeat,
      isTsumo,
      base: scored.base,
      honba: state.honba,
      sticks: state.riichiSticks,
    });
    state.riichiSticks = 0;
    const scoreDeltas = deltas as [number, number, number, number];
    const scoring = {
      han: scored.han,
      fu: scored.fu,
      scoreText: scored.text,
      yaku: scored.yaku,
    };
    if (kind === HandEndKind.Tsumo) {
      return {
        kind: HandEndKind.Tsumo,
        winner,
        winningTile,
        scoreDeltas,
        ...scoring,
      };
    }
    return {
      kind: HandEndKind.Ron,
      winner,
      loser: loser!,
      winningTile,
      scoreDeltas,
      ...scoring,
    };
  }

  scoreExhaustiveDraw(
    _state: KyokuState,
    tenpaiFlags: readonly [boolean, boolean, boolean, boolean],
  ): HandEndSummary {
    const deltas = ryuukyokuDeltas([...tenpaiFlags]);
    const tenpaiSeats = ([0, 1, 2, 3] as const).filter((seat) => tenpaiFlags[seat]);
    return {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: deltas as [number, number, number, number],
      tenpaiSeats,
    };
  }
}

function isTenpaiAfterDiscard(
  player: KyokuState['players'][SeatIndex],
  discard: TileCode,
): boolean {
  const remaining = player.concealed.filter((t) => t !== discard);
  if (remaining.length % 3 !== 1) return false;
  return waitingTiles(remaining, player.melds.length).length > 0;
}

export const mahjongSoulStandardPolicy = new MahjongSoulStandardPolicy();
