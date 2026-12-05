import { KyokuTurnPhase, MeldKind } from '@paifu/game-protocol';
import type { SeatIndex } from '../seat.js';
import type { PlayerState } from '../player-state.js';
import type { WinMatchContext, WinMatchRon } from './yaku/conditional-yaku-context.js';

export function winnerPlayer(match: WinMatchContext): PlayerState {
  return match.kyoku.players[match.winner];
}

export function loserPlayer(match: WinMatchRon): PlayerState {
  return match.kyoku.players[match.loser];
}

/** Double riichi: winner declared before any other seat discarded. */
export function isDoubleRiichi(match: WinMatchContext): boolean {
  const winner = winnerPlayer(match);
  if (!winner.riichi) return false;
  for (let seat = 0; seat < 4; seat++) {
    const discards = match.kyoku.players[seat as SeatIndex].discards.length;
    if (seat === match.winner) {
      if (discards > 1) return false;
    } else if (discards > 0) return false;
  }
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
