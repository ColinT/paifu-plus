import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  ClaimWindowKind,
  kyokuStateSharedFields,
  type HandEndSummary,
  type KyokuLastDiscard,
  type KyokuState,
  type MatchRuleset,
  type OriginalSeat,
  type TileId,
} from '@paifu/riichi-core';
import { createAgariYakuContextFromKyoku } from './agari/agari-yaku-context.js';
import { isStandardAgari } from './agari/is-standard-agari.js';
import {
  getHandEndPaymentsWithRiichiDeposits,
  revertPendingRiichiDeclaration,
} from './draw-discard-riichi-replay.js';
import { getScoreDeltasFromHandEndPayments } from './scoring/get-agari-hand-end-payments.js';
import { isPlayerInTileFuriten } from './is-player-in-tile-furiten.js';
import {
  getHandEndWinRevealsForRon,
  getHandEndWinRevealsForTsumo,
} from './get-hand-end-win-reveals.js';
import { getBestWinningAgariOutcome } from './scoring/get-best-winning-agari-outcome.js';

export function isPlayerAgariOnTsumo(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): boolean {
  const player = kyoku.players[winnerOriginalSeat];
  if (player.lastDrawnTile === null) {
    return false;
  }
  return isStandardAgari(
    ruleset,
    createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, {
      isTsumo: true,
      winningTileId: player.lastDrawnTile,
    }),
  );
}

export function isPlayerAgariOnRon(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  calledTileId: TileId,
  ruleset: MatchRuleset,
): boolean {
  return isStandardAgari(
    ruleset,
    createAgariYakuContextFromKyoku(kyoku, winnerOriginalSeat, {
      isTsumo: false,
      winningTileId: calledTileId,
    }),
  );
}

export function isPlayerRonLegal(
  kyoku: KyokuState,
  winnerOriginalSeat: OriginalSeat,
  calledTileId: TileId,
  ruleset: MatchRuleset,
): boolean {
  return (
    isPlayerAgariOnRon(kyoku, winnerOriginalSeat, calledTileId, ruleset) &&
    !isPlayerInTileFuriten(kyoku, winnerOriginalSeat, ruleset)
  );
}

function buildTsumoHandEnd(
  state: KyokuState,
  winner: OriginalSeat,
  ruleset: MatchRuleset,
): HandEndSummary {
  const player = state.players[winner];
  const winningTileId = player.lastDrawnTile;
  if (winningTileId === null) {
    throw new Error('tsumo without last drawn tile');
  }
  const scoring = getBestWinningAgariOutcome(
    ruleset,
    state,
    winner,
    { isTsumo: true, winningTileId },
    null,
  );
  const payments = getHandEndPaymentsWithRiichiDeposits(state, scoring.payments);
  return {
    kind: HandEndKind.Tsumo,
    winner,
    winningTileId,
    payments,
    scoreDeltas: getScoreDeltasFromHandEndPayments(payments),
    han: scoring.han,
    fu: scoring.fu,
    scoreText: scoring.scoreText,
    yaku: scoring.yaku,
    winReveals: getHandEndWinRevealsForTsumo(state, winner, winningTileId),
  };
}

function buildRonHandEnd(
  state: KyokuState,
  winner: OriginalSeat,
  lastDiscard: KyokuLastDiscard,
  ruleset: MatchRuleset,
): HandEndSummary {
  const scoring = getBestWinningAgariOutcome(
    ruleset,
    state,
    winner,
    { isTsumo: false, winningTileId: lastDiscard.tileId },
    lastDiscard.seat,
  );
  const payments = getHandEndPaymentsWithRiichiDeposits(state, scoring.payments);
  return {
    kind: HandEndKind.Ron,
    winner,
    loser: lastDiscard.seat,
    winningTileId: lastDiscard.tileId,
    payments,
    scoreDeltas: getScoreDeltasFromHandEndPayments(payments),
    han: scoring.han,
    fu: scoring.fu,
    scoreText: scoring.scoreText,
    yaku: scoring.yaku,
    winReveals: getHandEndWinRevealsForRon(state, winner, lastDiscard.tileId, []),
  };
}

export function applyTsumoWin(
  state: KyokuState,
  winner: OriginalSeat,
  ruleset: MatchRuleset,
): KyokuState {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== winner) {
    throw new Error('tsumo outside own discard phase');
  }
  if (!isPlayerAgariOnTsumo(state, winner, ruleset)) {
    throw new Error('tsumo on non-agari hand');
  }
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: buildTsumoHandEnd(state, winner, ruleset),
  };
}

export function applyRonWin(
  state: KyokuState,
  winner: OriginalSeat,
  lastDiscard: KyokuLastDiscard,
  ruleset: MatchRuleset,
): KyokuState {
  if (!isPlayerAgariOnRon(state, winner, lastDiscard.tileId, ruleset)) {
    throw new Error('ron on non-agari hand');
  }
  if (isPlayerInTileFuriten(state, winner, ruleset)) {
    throw new Error('ron while in tile furiten');
  }
  const isChankan =
    state.phase === KyokuTurnPhase.ClaimWindow && state.claimWindowKind === ClaimWindowKind.Kakan;
  if (!isChankan) {
    revertPendingRiichiDeclaration(state, lastDiscard.seat);
    const discarder = state.players[lastDiscard.seat];
    const pondEntry = discarder.discards[discarder.discards.length - 1];
    if (pondEntry === undefined || pondEntry.tileId !== lastDiscard.tileId) {
      throw new Error('ron tile is not the latest discard');
    }
    discarder.discards.pop();
  }
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: buildRonHandEnd(state, winner, lastDiscard, ruleset),
  };
}
