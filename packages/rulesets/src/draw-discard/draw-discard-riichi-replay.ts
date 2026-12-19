import { KyokuTurnPhase, PlayerRiichiDeclaration } from '@paifu/game-protocol';
import { isPlayerMenzen, type KyokuState, type OriginalSeat } from '@paifu/riichi-core';

function isDoubleRiichiWindow(state: KyokuState): boolean {
  if (state.phase === KyokuTurnPhase.Draw || state.phase === KyokuTurnPhase.Discard) {
    return state.latestDiscardOrCall === null;
  }
  return false;
}

function getPlayerRiichiDeclarationForDeclare(
  menzen: boolean,
  isDouble: boolean,
): PlayerRiichiDeclaration {
  if (menzen) {
    return isDouble ? PlayerRiichiDeclaration.DoubleRiichi : PlayerRiichiDeclaration.Riichi;
  }
  return isDouble ? PlayerRiichiDeclaration.DoubleOpenRiichi : PlayerRiichiDeclaration.OpenRiichi;
}

export function applyRiichiDeclaration(state: KyokuState, originalSeat: OriginalSeat): KyokuState {
  const player = state.players[originalSeat];
  if (player.riichiDeclaration !== PlayerRiichiDeclaration.None) {
    return state;
  }
  const declaration = getPlayerRiichiDeclarationForDeclare(
    isPlayerMenzen(player),
    isDoubleRiichiWindow(state),
  );
  player.riichiDeclaration = declaration;
  state.riichiDeclaredThisTurnOriginalSeat = originalSeat;
  state.ippatsuEligibleOriginalSeat = originalSeat;
  return state;
}

export function clearRiichiDeclaredThisTurnOnKyoku(state: KyokuState): void {
  state.riichiDeclaredThisTurnOriginalSeat = null;
}

export function voidIppatsuIfDeclarerDiscards(
  state: KyokuState,
  discardingOriginalSeat: OriginalSeat,
): void {
  if (state.ippatsuEligibleOriginalSeat === discardingOriginalSeat) {
    state.ippatsuEligibleOriginalSeat = null;
  }
}

export function voidIppatsuOnOpenCall(state: KyokuState): void {
  state.ippatsuEligibleOriginalSeat = null;
}
