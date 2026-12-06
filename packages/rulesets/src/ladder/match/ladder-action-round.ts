import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  ORIGINAL_SEATS_COMPASS_ORDER,
  OriginalSeat,
  gameActionToWire,
  getLegalTileActions,
  latestDealEvent,
  originalSeatToSeatIndex,
  relativeSeat,
  seatIndexToOriginalSeat,
  tileGameActionsEqual,
  type KyokuEvent,
  type KyokuState,
  type MatchRecord,
  type PlayerAction,
  type RiichiRuleset,
  type SeatIndex,
  type TileGameAction,
} from '@paifu/riichi-core';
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
    if (action.kind === GameActionKind.Riichi && player.score < 1000) return false;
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

export function requiredResponders(
  record: MatchRecord,
  ruleset: RiichiRuleset,
): readonly OriginalSeat[] {
  return ORIGINAL_SEATS_COMPASS_ORDER.filter(
    (seat) => actionRoundParticipation(record, seat, ruleset) === 'required',
  );
}

export function isBeatReady(
  record: MatchRecord,
  partial: ReadonlyMap<OriginalSeat, TileGameAction>,
  ruleset: RiichiRuleset,
): boolean {
  return requiredResponders(record, ruleset).every((seat) => partial.has(seat));
}

function validateResponse(
  record: MatchRecord,
  seat: OriginalSeat,
  action: TileGameAction,
  ruleset: RiichiRuleset,
): string | null {
  const legal = ladderLegalTileActions(record, seat, ruleset);
  if (!legal.some((candidate) => tileGameActionsEqual(candidate, action))) {
    return 'action not legal for seat';
  }
  return null;
}

/** Merge auto-pass for pass-only seats; validate every required seat has a response. */
export function completeBeatResponses(
  record: MatchRecord,
  partial: ReadonlyMap<OriginalSeat, TileGameAction>,
  ruleset: RiichiRuleset,
): ReadonlyMap<OriginalSeat, TileGameAction> | { readonly error: string } {
  const merged = new Map<OriginalSeat, TileGameAction>(partial);

  for (const seat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const participation = actionRoundParticipation(record, seat, ruleset);
    if (participation === 'pass-only' && !merged.has(seat)) {
      merged.set(seat, { kind: GameActionKind.Pass });
    }
  }

  for (const seat of requiredResponders(record, ruleset)) {
    const action = merged.get(seat);
    if (!action) {
      return { error: `missing response from ${seat}` };
    }
    const invalid = validateResponse(record, seat, action, ruleset);
    if (invalid) return { error: invalid };
  }

  for (const [seat, action] of merged) {
    const participation = actionRoundParticipation(record, seat, ruleset);
    if (participation === 'omit') continue;
    const invalid = validateResponse(record, seat, action, ruleset);
    if (invalid) return { error: invalid };
  }

  return merged;
}

function playerActionEvent(
  record: MatchRecord,
  seat: OriginalSeat,
  action: TileGameAction,
): KyokuEvent {
  const wire: PlayerAction = gameActionToWire(record.tileCatalog, action);
  return { kind: 'playerAction', seat, action: wire };
}

function claimActionPriority(kind: GameActionKind): number {
  switch (kind) {
    case GameActionKind.Ron:
      return 40;
    case GameActionKind.Daiminkan:
    case GameActionKind.Pon:
      return 30;
    case GameActionKind.Chi:
      return 20;
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return 10;
    default:
      return 0;
  }
}

type SeatClaim = {
  readonly seat: OriginalSeat;
  readonly seatIndex: SeatIndex;
  readonly action: TileGameAction;
};

function pickClaimWinner(state: KyokuState, claims: readonly SeatClaim[]): SeatClaim {
  const discarder = state.lastDiscard!.seat;
  const sorted = [...claims].sort((left, right) => {
    const priorityDelta =
      claimActionPriority(right.action.kind) - claimActionPriority(left.action.kind);
    if (priorityDelta !== 0) return priorityDelta;
    const leftRelative = relativeSeat(discarder, left.seatIndex);
    const rightRelative = relativeSeat(discarder, right.seatIndex);
    return leftRelative - rightRelative;
  });
  return sorted[0]!;
}

function nonDiscarderSeats(discarder: SeatIndex): SeatIndex[] {
  return ([0, 1, 2, 3] as const).filter((seat) => seat !== discarder);
}

export function resolveBeatToEvents(
  record: MatchRecord,
  responses: ReadonlyMap<OriginalSeat, TileGameAction>,
  ruleset: RiichiRuleset,
): readonly KyokuEvent[] | { readonly error: string } {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) return { error: 'kyokuLog missing deal event' };

  const state = replayKyokuFromRecord(record, ruleset);

  const claims: SeatClaim[] = [];
  for (const [seat, action] of responses) {
    if (action.kind === GameActionKind.Pass) continue;
    const seatIndex = originalSeatToSeatIndex(seat, deal.dealerOriginalSeat);
    claims.push({ seat, seatIndex, action });
  }

  if (state.phase === KyokuTurnPhase.ClaimWindow && state.lastDiscard) {
    const discarder = state.lastDiscard.seat;
    const callClaims = claims.filter((entry) => entry.seatIndex !== discarder);
    if (callClaims.length > 0) {
      const winner = pickClaimWinner(state, callClaims);
      if (winner.action.kind === GameActionKind.Ron) {
        const ronClaims = callClaims.filter((c) => c.action.kind === GameActionKind.Ron);
        if (ronClaims.length > 1) {
          const ordered = [...ronClaims].sort(
            (left, right) =>
              relativeSeat(discarder, left.seatIndex) - relativeSeat(discarder, right.seatIndex),
          );
          const [first, ...rest] = ordered;
          if (rest.length > 0) {
            return {
              error:
                'simultaneous multi-ron not supported yet; only the first ron in headbump order is applied',
            };
          }
          return [playerActionEvent(record, first!.seat, first!.action)];
        }
      }
      return [playerActionEvent(record, winner.seat, winner.action)];
    }

    const events: KyokuEvent[] = [];
    for (const seatIndex of nonDiscarderSeats(discarder)) {
      const original = seatIndexToOriginalSeat(seatIndex, deal.dealerOriginalSeat);
      const action = responses.get(original);
      if (!action || action.kind !== GameActionKind.Pass) {
        return { error: 'claim window beat requires pass from non-calling seats' };
      }
      events.push(playerActionEvent(record, original, action));
    }
    return events;
  }

  if (state.phase === KyokuTurnPhase.ExhaustiveDraw && state.turnSeat !== null) {
    const original = seatIndexToOriginalSeat(state.turnSeat, deal.dealerOriginalSeat);
    const action = responses.get(original);
    if (!action) return { error: 'missing exhaustive draw declaration' };
    return [playerActionEvent(record, original, action)];
  }

  if (state.turnSeat !== null) {
    const original = seatIndexToOriginalSeat(state.turnSeat, deal.dealerOriginalSeat);
    const action = responses.get(original);
    if (!action) return { error: 'missing action from turn seat' };
    const turnClaims = claims.filter((c) => c.seatIndex === state.turnSeat);
    if (turnClaims.length !== 1) {
      return { error: 'expected exactly one action from the turn seat' };
    }
    return [playerActionEvent(record, original, action)];
  }

  return { error: 'no actionable beat in current kyoku phase' };
}
