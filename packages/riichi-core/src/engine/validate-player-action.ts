import { GameActionKind } from '@paifu/game-protocol';
import type { PlayerAction } from '../actions.js';
import type { KyokuState } from '../kyoku-state.js';
import { waitingTiles } from '../hand-analysis.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import { defaultChiitoitsuMode } from '../scoring/chiitoitsu.js';
import { isLegalWin } from '../scoring/legal-win.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';
import { gameActionFromWire } from '../wire-game-action.js';

export function validatePlayerAction(
  ruleset: RiichiRuleset,
  state: KyokuState,
  seat: SeatIndex,
  action: PlayerAction,
): string | null {
  const player = state.players[seat];
  const decoded = gameActionFromWire(state.tileCatalog, action);
  if (decoded.kind === GameActionKind.Riichi) {
    if (!player.menzen) return 'open hand cannot declare riichi';
    if (player.riichi) return 'already in riichi';
    if (!isTenpaiAfterDiscard(state, player, decoded.tile, ruleset))
      return 'not tenpai after riichi discard';
  }
  if (decoded.kind === GameActionKind.Tsumo) {
    const winTile = player.concealed[player.concealed.length - 1];
    if (winTile === undefined || !isLegalWin(state, seat, true, winTile, ruleset)) {
      return 'no valid tsumo';
    }
  }
  if (decoded.kind === GameActionKind.Ron) {
    const called = state.lastDiscard?.tile;
    if (called === undefined || !isLegalWin(state, seat, false, called, ruleset)) {
      return 'no valid ron';
    }
  }
  return null;
}

function isTenpaiAfterDiscard(
  state: KyokuState,
  player: KyokuState['players'][SeatIndex],
  discard: TileId,
  ruleset: RiichiRuleset,
): boolean {
  const catalog = state.tileCatalog;
  const remaining = player.concealed.filter((tile) => tile !== discard);
  if (remaining.length % 3 !== 1) return false;
  const mode = ruleset.scoring.chiitoitsuMode ?? defaultChiitoitsuMode();
  return (
    waitingTiles(catalog, remaining, player.melds.length, ruleset.scoringShape, mode).length > 0
  );
}
