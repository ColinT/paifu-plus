import type {
  HandEndSummary,
  KyokuState,
  LegalAction,
  PlayerAction,
  RiichiRulesetPolicy,
  SeatIndex,
  TileCode,
} from '@paifu/riichi-core';
import { tile, waitingTiles } from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';

function seededRandom(seed: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = Math.imul(h ^ (h >>> 15), 1 | h);
    t ^= t + Math.imul(t ^ (t >>> 7), 61 | t);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Mahjong Soul 四人東-style standard rules (server authoritative subset).
 * Scoring uses a simplified placeholder until @paifu/riichi-core integrates the PaifuPlus scorer.
 */
export class MahjongSoulStandardPolicy implements RiichiRulesetPolicy {
  readonly id = RulesetId.MahjongSoulStandard;
  readonly displayName = 'Mahjong Soul (standard 4p East)';
  readonly startingScore = 25000;
  readonly redFiveTiles = [tile('m', 5, true), tile('p', 5, true), tile('s', 5, true)] as const;

  createSeededRandom(seed: string): () => number {
    return seededRandom(seed);
  }

  refineLegalActions(_state: KyokuState, _seat: SeatIndex, actions: LegalAction[]): LegalAction[] {
    return actions;
  }

  validateAction(state: KyokuState, seat: SeatIndex, action: PlayerAction): string | null {
    const player = state.players[seat];
    if (action.kind === 'riichi') {
      if (!player.menzen) return 'open hand cannot declare riichi';
      if (player.riichi) return 'already in riichi';
      if (!isTenpaiAfterDiscard(player, action.tile)) return 'not tenpai after riichi discard';
    }
    return null;
  }

  scoreWin(
    state: KyokuState,
    winner: SeatIndex,
    kind: 'tsumo' | 'ron',
    loser: SeatIndex | null,
    _winningTile: TileCode,
  ): HandEndSummary {
    const deltas: [number, number, number, number] = [0, 0, 0, 0];
    const base = 3900;
    const stickBonus = state.riichiSticks * 1000;
    if (kind === 'tsumo') {
      const each = Math.ceil(base / 3);
      const dealerPays = Math.ceil((base * 2) / 3);
      for (let s = 0; s < 4; s++) {
        if (s === winner) continue;
        const pay = s === state.dealerSeat || winner === state.dealerSeat ? dealerPays : each;
        deltas[s as SeatIndex] -= pay;
        deltas[winner] += pay;
      }
    } else if (loser !== null) {
      deltas[loser] -= base;
      deltas[winner] += base;
    }
    deltas[winner] += stickBonus;
    state.riichiSticks = 0;
    return {
      kind,
      winner,
      loser: loser ?? undefined,
      winningTile: _winningTile,
      scoreDeltas: deltas,
    };
  }

  scoreExhaustiveDraw(state: KyokuState): HandEndSummary {
    const deltas: [number, number, number, number] = [0, 0, 0, 0];
    const tenpai: SeatIndex[] = [];
    for (let s = 0; s < 4; s++) {
      const seat = s as SeatIndex;
      const p = state.players[seat];
      if (waitingTiles(p.concealed, p.melds.length).length > 0) tenpai.push(seat);
    }
    if (tenpai.length > 0 && tenpai.length < 4) {
      const pay = 3000 / tenpai.length;
      const notenCount = 4 - tenpai.length;
      const eachPay = 3000 / notenCount;
      for (const s of tenpai) deltas[s] += eachPay;
      for (let s = 0; s < 4; s++) {
        if (!tenpai.includes(s as SeatIndex)) deltas[s as SeatIndex] -= pay;
      }
    }
    return { kind: 'ryuukyoku', scoreDeltas: deltas };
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
