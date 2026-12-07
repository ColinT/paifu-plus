import { KyokuTurnPhase, MeldKind } from '@paifu/game-protocol';
import type { KyokuState } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import type { PlayerState } from '../player-state.js';
import type { WinMatchContext, WinMatchRon } from './yaku/conditional-yaku-context.js';

export function winnerPlayer(match: WinMatchContext): PlayerState {
  return match.kyoku.players[match.winner];
}

export function loserPlayer(match: WinMatchRon): PlayerState {
  return match.kyoku.players[match.loser];
}

/**
 * True when the table has any call (open meld or kan). Kita is not modeled on {@link KyokuState} yet.
 */
export function tableHasCalls(kyoku: KyokuState): boolean {
  for (const player of kyoku.players) {
    if (player.melds.length > 0) return true;
  }
  return false;
}

/**
 * Double riichi: winner declared riichi on their first discard (first turn to discard),
 * with no chi/pon/kan (any form) on the table yet. Other seats may have discarded.
 */
export function isDoubleRiichi(match: WinMatchContext): boolean {
  const winner = winnerPlayer(match);
  if (!winner.riichi || winner.openRiichi) return false;
  if (winner.discards.length !== 1) return false;
  if (tableHasCalls(match.kyoku)) return false;
  return true;
}

export function isHaitei(match: WinMatchContext, isTsumo: boolean): boolean {
  return isTsumo && match.kyoku.wall.length === 0;
}

export function isHoutei(match: WinMatchContext, isTsumo: boolean): boolean {
  if (isTsumo) return isHaitei(match, true);
  return match.kyoku.wall.length === 0;
}

export function isRinshanWin(match: WinMatchContext): boolean {
  const player = winnerPlayer(match);
  return (
    player.lastDrawnTile !== null &&
    match.kyoku.tileCatalog.sameIdentity(player.lastDrawnTile, match.winningTile)
  );
}

export function isChankanWin(match: WinMatchContext, isTsumo: boolean): boolean {
  if (isTsumo) return false;
  const { kyoku } = match;
  if (kyoku.phase !== KyokuTurnPhase.ClaimWindow || !kyoku.lastDiscard) return false;
  const discarder = kyoku.players[kyoku.lastDiscard.seat];
  const upgraded = discarder.melds.some((meld) => meld.kind === MeldKind.Kakan);
  return upgraded;
}

/** True when every tile on the loser’s discard pond would have dealt in to the winner (proof defense). */
export function loserProvesAllDiscardsWouldDealIn(
  _match: WinMatchRon,
  _winner: SeatIndex,
): boolean {
  void _match;
  void _winner;
  // Needs exhaustive furiten / tenpai analysis over the pond at deal-in time.
  return false;
}
