import { GameActionKind } from '@paifu/game-protocol';
import type { PlayerAction } from '../actions.js';
import type { KyokuState } from '../kyoku-state.js';
import { waitingTiles } from '../hand-analysis.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import { isLegalWin } from '../scoring/legal-win.js';
import type { SeatIndex } from '../seat.js';
import type { TileCode } from '../tiles.js';

export function validatePlayerAction(
  ruleset: RiichiRuleset,
  state: KyokuState,
  seat: SeatIndex,
  action: PlayerAction,
): string | null {
  const player = state.players[seat];
  const { scoring, yakuScoring } = ruleset;
  if (action.kind === GameActionKind.Riichi) {
    if (!player.menzen) return 'open hand cannot declare riichi';
    if (player.riichi) return 'already in riichi';
    if (!isTenpaiAfterDiscard(player, action.tile)) return 'not tenpai after riichi discard';
  }
  if (action.kind === GameActionKind.Tsumo) {
    const winTile = player.concealed[player.concealed.length - 1];
    if (winTile === undefined || !isLegalWin(state, seat, true, winTile, scoring, yakuScoring)) {
      return 'no valid tsumo';
    }
  }
  if (action.kind === GameActionKind.Ron) {
    const called = state.lastDiscard?.tile;
    if (called === undefined || !isLegalWin(state, seat, false, called, scoring, yakuScoring)) {
      return 'no valid ron';
    }
  }
  return null;
}

function isTenpaiAfterDiscard(
  player: KyokuState['players'][SeatIndex],
  discard: TileCode,
): boolean {
  const remaining = player.concealed.filter((tile) => tile !== discard);
  if (remaining.length % 3 !== 1) return false;
  return waitingTiles(remaining, player.melds.length).length > 0;
}
