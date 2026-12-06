import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  OriginalSeat,
  advanceDrawPhase,
  applyPlayerAction,
  defaultChiitoitsuMode,
  gameActionFromWire,
  gameActionToWire,
  latestDealEvent,
  originalSeatToSeatIndex,
  seatIndexToOriginalSeat,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  type MatchRecord,
  type PlayerState,
  type RiichiRuleset,
  type SeatIndex,
  type TileGameAction,
} from '@paifu/riichi-core';
import { applyClaimWindowResponse } from './ladder-claim-window.js';

function makePlayer(
  seat: SeatIndex,
  original: OriginalSeat,
  score: number,
  concealed: readonly import('@paifu/riichi-core').TileId[],
): PlayerState {
  return {
    seat,
    playerId: original,
    displayName: original,
    score,
    concealed: [...concealed],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichi: false,
    openRiichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
  };
}

function kyokuStateFromDeal(
  deal: DealKyokuEvent,
  record: MatchRecord,
  ruleset: RiichiRuleset,
): KyokuState {
  const catalog = record.tileCatalog;
  const dealerSeat = 0 as SeatIndex;
  const players: KyokuState['players'] = [
    makePlayer(0, seatIndexToOriginalSeat(0, deal.dealerOriginalSeat), 0, []),
    makePlayer(1, seatIndexToOriginalSeat(1, deal.dealerOriginalSeat), 0, []),
    makePlayer(2, seatIndexToOriginalSeat(2, deal.dealerOriginalSeat), 0, []),
    makePlayer(3, seatIndexToOriginalSeat(3, deal.dealerOriginalSeat), 0, []),
  ];

  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    const original = seatIndexToOriginalSeat(seatIndex as SeatIndex, deal.dealerOriginalSeat);
    const concealed = deal.concealed[original] ?? [];
    players[seatIndex as SeatIndex] = makePlayer(
      seatIndex as SeatIndex,
      original,
      record.match.scores.get(original) ?? ruleset.startingScore,
      sortHand(catalog, [...concealed]),
    );
  }

  const dealerHand = players[dealerSeat].concealed;

  return {
    tileCatalog: catalog,
    chiitoitsuMode: ruleset.chiitoitsuMode ?? defaultChiitoitsuMode(),
    round: deal.roundIndex,
    honba: deal.honba,
    riichiSticks: deal.riichiSticks,
    dealerSeat,
    players,
    wall: [...deal.wall],
    deadWall: [...deal.deadWall],
    doraIndicators: [...deal.doraIndicators],
    uraIndicators: [...deal.uraIndicators],
    turnSeat: dealerSeat,
    phase: dealerHand.length % 3 === 2 ? KyokuTurnPhase.Discard : KyokuTurnPhase.Draw,
    lastDiscard: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    handEnd: null,
    exhaustiveDraw: null,
  };
}

export function applyActionLikeMatchRoom(
  state: KyokuState,
  seat: SeatIndex,
  action: TileGameAction,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  let current = state;
  if (current.phase === KyokuTurnPhase.Draw && current.turnSeat === seat) {
    current = advanceDrawPhase(current, ruleset);
    if (current.phase === KyokuTurnPhase.ExhaustiveDraw) {
      return { state: current };
    }
  }

  if (current.phase === KyokuTurnPhase.ClaimWindow && action.kind !== GameActionKind.Kyuushu) {
    const claimResult = applyClaimWindowResponse(current, seat, action, ruleset);
    if (claimResult.error) return claimResult;
    current = claimResult.state;
  } else {
    const wire = gameActionToWire(current.tileCatalog, action);
    const result = applyPlayerAction(current, seat, wire, ruleset);
    if (result.error) return result;
    current = result.state;
  }

  if (current.phase === KyokuTurnPhase.Draw && current.turnSeat !== null) {
    current = advanceDrawPhase(current, ruleset);
  }
  return { state: current };
}

export function replayKyokuFromRecord(record: MatchRecord, ruleset: RiichiRuleset): KyokuState {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyokuLog missing deal event');
  }

  let state = kyokuStateFromDeal(deal, record, ruleset);
  for (const event of record.kyokuLog) {
    if (event.kind !== 'playerAction') continue;
    const seatIndex = originalSeatToSeatIndex(event.seat, deal.dealerOriginalSeat);
    const decoded = gameActionFromWire(state.tileCatalog, event.action);
    const applied = applyActionLikeMatchRoom(state, seatIndex, decoded, ruleset);
    if (applied.error) {
      throw new Error(`replay failed: ${applied.error}`);
    }
    state = applied.state;
  }
  return state;
}
