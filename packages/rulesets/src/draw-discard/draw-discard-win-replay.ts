import { HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  kyokuStateSharedFields,
  type HandEndSummary,
  type KyokuLastDiscard,
  type KyokuState,
  type OriginalSeat,
  type PlayerState,
  type TileId,
} from '@paifu/riichi-core';
import { createAgariYakuContext } from './agari/agari-yaku-context.js';
import { isStandardAgari } from './agari/is-standard-agari.js';
import { drawDiscardDemoRuleset } from './draw-discard-ruleset.js';
import { getBestWinningAgariOutcome } from './scoring/get-best-winning-agari-outcome.js';

export function isPlayerAgariOnTsumo(
  player: PlayerState,
  chiitoitsuMode: KyokuState['chiitoitsuMode'],
): boolean {
  if (player.lastDrawnTile === null) {
    return false;
  }
  return isStandardAgari(
    createAgariYakuContext(player, {
      isTsumo: true,
      winningTileId: player.lastDrawnTile,
      chiitoitsuMode,
    }),
  );
}

export function isPlayerAgariOnRon(
  player: PlayerState,
  calledTileId: TileId,
  chiitoitsuMode: KyokuState['chiitoitsuMode'],
): boolean {
  return isStandardAgari(
    createAgariYakuContext(player, {
      isTsumo: false,
      winningTileId: calledTileId,
      chiitoitsuMode,
    }),
  );
}

function buildTsumoHandEnd(state: KyokuState, winner: OriginalSeat): HandEndSummary {
  const player = state.players[winner];
  const winningTileId = player.lastDrawnTile;
  if (winningTileId === null) {
    throw new Error('tsumo without last drawn tile');
  }
  const scoring = getBestWinningAgariOutcome(
    drawDiscardDemoRuleset,
    state,
    winner,
    { isTsumo: true, winningTileId },
    null,
  );
  return {
    kind: HandEndKind.Tsumo,
    winner,
    winningTileId,
    scoreDeltas: scoring.scoreDeltas,
    han: scoring.han,
    fu: scoring.fu,
    scoreText: scoring.scoreText,
    yaku: scoring.yaku,
  };
}

function buildRonHandEnd(
  state: KyokuState,
  winner: OriginalSeat,
  lastDiscard: KyokuLastDiscard,
): HandEndSummary {
  const scoring = getBestWinningAgariOutcome(
    drawDiscardDemoRuleset,
    state,
    winner,
    { isTsumo: false, winningTileId: lastDiscard.tileId },
    lastDiscard.seat,
  );
  return {
    kind: HandEndKind.Ron,
    winner,
    loser: lastDiscard.seat,
    winningTileId: lastDiscard.tileId,
    scoreDeltas: scoring.scoreDeltas,
    han: scoring.han,
    fu: scoring.fu,
    scoreText: scoring.scoreText,
    yaku: scoring.yaku,
  };
}

export function applyTsumoWin(state: KyokuState, winner: OriginalSeat): KyokuState {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== winner) {
    throw new Error('tsumo outside own discard phase');
  }
  const player = state.players[winner];
  if (!isPlayerAgariOnTsumo(player, state.chiitoitsuMode)) {
    throw new Error('tsumo on non-agari hand');
  }
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: buildTsumoHandEnd(state, winner),
  };
}

export function applyRonWin(
  state: KyokuState,
  winner: OriginalSeat,
  lastDiscard: KyokuLastDiscard,
): KyokuState {
  const player = state.players[winner];
  if (!isPlayerAgariOnRon(player, lastDiscard.tileId, state.chiitoitsuMode)) {
    throw new Error('ron on non-agari hand');
  }
  const discarder = state.players[lastDiscard.seat];
  const pondEntry = discarder.discards[discarder.discards.length - 1];
  if (pondEntry === undefined || pondEntry.tileId !== lastDiscard.tileId) {
    throw new Error('ron tile is not the latest discard');
  }
  discarder.discards.pop();
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: buildRonHandEnd(state, winner, lastDiscard),
  };
}
