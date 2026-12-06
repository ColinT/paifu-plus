import { KyokuTurnPhase } from '@paifu/game-protocol';
import { defaultChiitoitsuMode } from '@paifu/riichi-core';
import type { KyokuState, RiichiRuleset, SeatIndex, TileCatalog } from '@paifu/riichi-core';
import { waitingTiles } from '@paifu/riichi-core';
import type { TileId } from '@paifu/riichi-core';
import type { PlayerState } from '@paifu/riichi-core';

/** Ladder v1: discard furiten — player discarded a tile that remains in their waits on this call. */
export function isRonFuriten(state: KyokuState, seat: SeatIndex, ruleset: RiichiRuleset): boolean {
  if (state.phase !== KyokuTurnPhase.ClaimWindow || !state.lastDiscard) return false;
  if (state.lastDiscard.seat === seat) return false;

  const player = state.players[seat];
  const called = state.lastDiscard.tile;
  const catalog = state.tileCatalog;
  const waits = waitsAfterCall(catalog, player, called, ruleset);
  if (waits.length === 0) return false;

  const waitIdentities = new Set(waits.map((tile) => catalog.tileIdentity(tile)));
  for (const pond of player.discards) {
    if (waitIdentities.has(catalog.tileIdentity(pond.tile))) return true;
  }
  return false;
}

function waitsAfterCall(
  catalog: TileCatalog,
  player: PlayerState,
  called: TileId,
  ruleset: RiichiRuleset,
): TileId[] {
  const mode = ruleset.chiitoitsuMode ?? defaultChiitoitsuMode();
  const withCall = [...player.concealed, called];
  if (withCall.length % 3 !== 2) return [];
  return waitingTiles(catalog, withCall, player.melds.length, ruleset.scoringShape, mode);
}
