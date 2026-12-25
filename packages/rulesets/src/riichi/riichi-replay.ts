import {
  DiscardSource,
  KyokuTurnPhase,
  PlayerRiichiDeclaration,
  type HandEndPayment,
} from '@paifu/game-protocol';
import {
  getLiveWallTileCount,
  isPlayerInRiichi,
  isPlayerMenzen,
  ORIGINAL_SEATS_COMPASS_ORDER,
  originalSeatOrdinal,
  type KyokuState,
  type MatchRuleset,
  type OriginalSeat,
  type TileId,
} from '@paifu/riichi-core';
import { isPlayerTenpaiAfterDiscard } from './is-player-tenpai.js';
import {
  getRiichiDepositPayments,
  getRyuukyokuNotenPayments,
  getScoreDeltasFromHandEndPayments,
} from './scoring/get-agari-hand-end-payments.js';
import { getTenpaiOriginalSeatsForKyoku } from './is-player-tenpai.js';
import { RIICHI_MINIMUM_LIVE_WALL_TILE_COUNT, RIICHI_STICK_POINTS } from './riichi-stick.js';

function isDoubleRiichiWindow(state: KyokuState): boolean {
  if (state.phase === KyokuTurnPhase.Draw || state.phase === KyokuTurnPhase.Discard) {
    return state.latestDiscardOrCall === null;
  }
  return false;
}

function getPlayerRiichiDeclarationForDeclare(isDouble: boolean): PlayerRiichiDeclaration {
  return isDouble ? PlayerRiichiDeclaration.DoubleRiichi : PlayerRiichiDeclaration.Riichi;
}

export function applyRiichiDeclaration(state: KyokuState, originalSeat: OriginalSeat): KyokuState {
  const player = state.players[originalSeat];
  if (player.riichiDeclaration !== PlayerRiichiDeclaration.None) {
    return state;
  }
  const declaration = getPlayerRiichiDeclarationForDeclare(isDoubleRiichiWindow(state));
  player.riichiDeclaration = declaration;
  state.riichiDeclaredThisTurnOriginalSeat = originalSeat;
  state.ippatsuEligibleOriginalSeat = originalSeat;
  return state;
}

export function isLegalRiichiDeclaration(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  source: DiscardSource,
  ruleset: MatchRuleset,
): boolean {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== originalSeat) {
    return false;
  }
  const player = state.players[originalSeat];
  if (isPlayerInRiichi(player.riichiDeclaration)) {
    return false;
  }
  if (!isPlayerMenzen(player)) {
    return false;
  }
  if (player.score < RIICHI_STICK_POINTS) {
    return false;
  }
  const liveWallTileCount = getLiveWallTileCount(state.wall, state.deadWallTileIds.length);
  if (liveWallTileCount < RIICHI_MINIMUM_LIVE_WALL_TILE_COUNT) {
    return false;
  }
  if (source === DiscardSource.Tsumogiri) {
    if (player.lastDrawnTile !== tileId) {
      return false;
    }
  } else if (!player.concealedTileIds.includes(tileId)) {
    return false;
  }
  return isPlayerTenpaiAfterDiscard(state, originalSeat, tileId, ruleset);
}

export function acceptPendingRiichiDeclaration(state: KyokuState): void {
  const originalSeat = state.riichiDeclaredThisTurnOriginalSeat;
  if (originalSeat === null) {
    return;
  }
  const player = state.players[originalSeat];
  if (!isPlayerInRiichi(player.riichiDeclaration)) {
    return;
  }
  player.score -= RIICHI_STICK_POINTS;
  state.riichiSticks += 1;
}

export function revertPendingRiichiDeclaration(
  state: KyokuState,
  discardingOriginalSeat: OriginalSeat,
): void {
  if (state.riichiDeclaredThisTurnOriginalSeat !== discardingOriginalSeat) {
    return;
  }
  const player = state.players[discardingOriginalSeat];
  player.riichiDeclaration = PlayerRiichiDeclaration.None;
  state.ippatsuEligibleOriginalSeat = null;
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

export function getRiichiDeclaredOriginalSeats(state: KyokuState): OriginalSeat[] {
  const seats: OriginalSeat[] = [];
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    if (isPlayerInRiichi(state.players[originalSeat].riichiDeclaration)) {
      seats.push(originalSeat);
    }
  }
  return seats;
}

export function getHandEndPaymentsWithRiichiDeposits(
  state: KyokuState,
  agariPayments: readonly HandEndPayment[],
): HandEndPayment[] {
  return [...agariPayments, ...getRiichiDepositPayments(getRiichiDeclaredOriginalSeats(state))];
}

export function getRyuukyokuHandEndScoreFields(
  state: KyokuState,
  ruleset: MatchRuleset,
): {
  readonly payments: HandEndPayment[];
  readonly scoreDeltas: readonly [number, number, number, number];
  readonly tenpaiSeats: readonly OriginalSeat[];
} {
  const isTenpaiByOriginalSeat = getTenpaiOriginalSeatsForKyoku(state, ruleset);
  const tenpaiSeats = ORIGINAL_SEATS_COMPASS_ORDER.filter(
    (originalSeat) => isTenpaiByOriginalSeat[originalSeat],
  );
  const payments = [
    ...getRyuukyokuNotenPayments(tenpaiSeats),
    ...getRiichiDepositPayments(getRiichiDeclaredOriginalSeats(state)),
  ];
  return {
    payments,
    scoreDeltas: getScoreDeltasFromHandEndPayments(payments),
    tenpaiSeats,
  };
}

export function getRiichiStickPaymentScoreDeltas(
  state: KyokuState,
  scoreDeltas: readonly [number, number, number, number],
): readonly [number, number, number, number] {
  const nextDeltas: [number, number, number, number] = [
    scoreDeltas[0],
    scoreDeltas[1],
    scoreDeltas[2],
    scoreDeltas[3],
  ];
  for (const originalSeat of getRiichiDeclaredOriginalSeats(state)) {
    nextDeltas[originalSeatOrdinal(originalSeat)] -= RIICHI_STICK_POINTS;
  }
  return nextDeltas;
}
