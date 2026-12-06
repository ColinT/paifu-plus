import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  gameActionToWire,
  getLegalTileActions,
  latestDealEvent,
  originalSeatToSeatIndex,
  seatIndexToOriginalSeat,
  tileGameActionsEqual,
  type ApplyPlayerActionResult,
  type KyokuEvent,
  type KyokuState,
  type MatchRecord,
  type PlayerAction,
  type RiichiRuleset,
  type SeatIndex,
  type TileGameAction,
} from '@paifu/riichi-core';
import { claimWindowResponded } from './ladder-claim-window.js';
import { isRonFuriten } from './ladder-furiten.js';
import { replayKyokuFromRecord } from './ladder-replay.js';

export type ActionRoundParticipation = 'omit' | 'pass-only' | 'required';

function filterLadderLegalActions(
  state: KyokuState,
  seatIndex: SeatIndex,
  ruleset: RiichiRuleset,
  actions: readonly TileGameAction[],
): TileGameAction[] {
  const player = state.players[seatIndex];
  return actions.filter((action) => {
    if (
      action.kind === GameActionKind.Riichi &&
      player.score < ruleset.matchPayments.riichiDeposit
    ) {
      return false;
    }
    if (action.kind === GameActionKind.Ron && isRonFuriten(state, seatIndex, ruleset)) {
      return false;
    }
    return true;
  });
}

export function ladderLegalTileActions(
  record: MatchRecord,
  seat: OriginalSeat,
  ruleset: RiichiRuleset,
): readonly TileGameAction[] {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return [];
  const state = replayKyokuFromRecord(record, ruleset);
  const seatIndex = originalSeatToSeatIndex(seat, deal.dealerOriginalSeat);
  if (claimWindowResponded(state, seatIndex)) return [];
  const legal = getLegalTileActions(state, seatIndex, ruleset);
  return filterLadderLegalActions(state, seatIndex, ruleset, legal);
}

export function actionRoundParticipation(
  record: MatchRecord,
  seat: OriginalSeat,
  ruleset: RiichiRuleset,
): ActionRoundParticipation {
  const legal = ladderLegalTileActions(record, seat, ruleset);
  if (legal.length === 0) return 'omit';
  if (legal.every((action) => action.kind === GameActionKind.Pass)) return 'pass-only';
  return 'required';
}

export function legalTileActionsBySeat(
  record: MatchRecord,
  ruleset: RiichiRuleset,
): ReadonlyMap<OriginalSeat, readonly TileGameAction[]> {
  const map = new Map<OriginalSeat, readonly TileGameAction[]>();
  for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const participation = actionRoundParticipation(record, seat, ruleset);
    if (participation !== 'required') continue;
    const legal = ladderLegalTileActions(record, seat, ruleset);
    if (legal.length > 0) map.set(seat, legal);
  }
  return map;
}

function playerActionEvent(
  record: MatchRecord,
  seat: OriginalSeat,
  action: TileGameAction,
): KyokuEvent {
  const wire: PlayerAction = gameActionToWire(record.tileCatalog, action);
  return { kind: 'playerAction', seat, action: wire };
}

export function applyPlayerActionToLog(
  record: MatchRecord,
  seat: OriginalSeat,
  action: TileGameAction,
  ruleset: RiichiRuleset,
): ApplyPlayerActionResult {
  const participation = actionRoundParticipation(record, seat, ruleset);
  if (participation !== 'required') {
    return { ok: false, error: 'seat cannot act this beat (pass-only or omitted)' };
  }
  const legal = ladderLegalTileActions(record, seat, ruleset);
  if (!legal.some((candidate) => tileGameActionsEqual(candidate, action))) {
    return { ok: false, error: 'action not legal for seat' };
  }
  return { ok: true, events: [playerActionEvent(record, seat, action)] };
}

export function nextImplicitPassAction(
  record: MatchRecord,
  ruleset: RiichiRuleset,
): KyokuEvent | null {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return null;

  const state = replayKyokuFromRecord(record, ruleset);
  if (state.phase !== KyokuTurnPhase.ClaimWindow || !state.lastDiscard) return null;

  const discarder = state.lastDiscard.seat;
  for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
    if (actionRoundParticipation(record, seat, ruleset) !== 'pass-only') continue;
    const seatIndex = originalSeatToSeatIndex(seat, deal.dealerOriginalSeat);
    if (seatIndex === discarder) continue;
    if (claimWindowResponded(state, seatIndex)) continue;
    return playerActionEvent(record, seat, { kind: GameActionKind.Pass });
  }
  return null;
}
