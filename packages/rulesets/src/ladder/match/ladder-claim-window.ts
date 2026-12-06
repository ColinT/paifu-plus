import { GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  applyPlayerAction,
  gameActionToWire,
  nextSeat,
  relativeSeat,
  type AgariComposition,
  type HandEndSummary,
  type KyokuState,
  type RiichiRuleset,
  type SeatIndex,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';

type SeatClaim = {
  readonly seatIndex: SeatIndex;
  readonly action: TileGameAction;
};

function claimActionPriority(kind: GameActionKind): number {
  switch (kind) {
    case GameActionKind.Ron:
      return 40;
    case GameActionKind.Daiminkan:
    case GameActionKind.Pon:
      return 30;
    case GameActionKind.Chi:
      return 20;
    default:
      return 0;
  }
}

export function claimWindowResponded(state: KyokuState, seat: SeatIndex): boolean {
  return state.claimPasses.has(seat) || state.claimWindowCalls.has(seat);
}

function nonDiscarderSeats(discarder: SeatIndex): SeatIndex[] {
  return ([0, 1, 2, 3] as const).filter((seat) => seat !== discarder);
}

function allClaimWindowSeatsResponded(state: KyokuState): boolean {
  if (!state.lastDiscard) return false;
  const discarder = state.lastDiscard.seat;
  return nonDiscarderSeats(discarder).every((seat) => claimWindowResponded(state, seat));
}

function pickClaimWinner(state: KyokuState, claims: readonly SeatClaim[]): SeatClaim {
  const discarder = state.lastDiscard!.seat;
  const sorted = [...claims].sort((left, right) => {
    const priorityDelta =
      claimActionPriority(right.action.kind) - claimActionPriority(left.action.kind);
    if (priorityDelta !== 0) return priorityDelta;
    return relativeSeat(discarder, left.seatIndex) - relativeSeat(discarder, right.seatIndex);
  });
  return sorted[0]!;
}

function clearClaimWindowStaging(state: KyokuState): void {
  state.claimPasses = new Set();
  state.claimWindowCalls = new Map();
}

function endHandWithSummary(state: KyokuState, summary: HandEndSummary): { state: KyokuState } {
  for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
    state.players[seatIndex as SeatIndex].score += summary.scoreDeltas[seatIndex];
  }
  state.riichiSticks = 0;
  state.handEnd = summary;
  state.phase = KyokuTurnPhase.Ended;
  clearClaimWindowStaging(state);
  return { state };
}

function ronHeadbumpOrder(discarder: SeatIndex, claims: readonly SeatClaim[]): SeatClaim[] {
  return [...claims]
    .filter((claim) => claim.action.kind === GameActionKind.Ron)
    .sort(
      (left, right) =>
        relativeSeat(discarder, left.seatIndex) - relativeSeat(discarder, right.seatIndex),
    );
}

function computeMultiRonSeatDeltas(
  state: KyokuState,
  ruleset: RiichiRuleset,
  compositions: readonly {
    readonly winnerSeatIndex: SeatIndex;
    readonly composition: AgariComposition;
  }[],
): [number, number, number, number] {
  const discarderSeat = state.lastDiscard!.seat;
  const deltas = [0, 0, 0, 0];
  const payments = ruleset.matchPayments;

  for (const win of compositions) {
    const { deltas: winDeltas } = payments.agariDeltas({
      winner: win.winnerSeatIndex,
      from: discarderSeat,
      dealerSeat: state.dealerSeat,
      isTsumo: false,
      base: win.composition.base,
      honba: state.honba,
      sticks: 0,
    });
    for (let seatIndex = 0; seatIndex < 4; seatIndex += 1) {
      deltas[seatIndex] += winDeltas[seatIndex] ?? 0;
    }
  }

  if (state.riichiSticks > 0 && compositions.length > 0) {
    const firstWinner = compositions[0]!.winnerSeatIndex;
    deltas[firstWinner] += state.riichiSticks * payments.riichiStickPayout;
  }

  return deltas as [number, number, number, number];
}

function buildMultiRonHandEnd(
  state: KyokuState,
  ruleset: RiichiRuleset,
  ronClaims: readonly SeatClaim[],
): HandEndSummary {
  const losingSeat = state.lastDiscard!.seat;
  const winningTile = state.lastDiscard!.tile;

  const compositions = ronClaims.map((claim) => {
    const scored = ruleset.winScoring.scoreWin({
      state,
      winner: claim.seatIndex,
      isTsumo: false,
      winningTile,
    });
    if (!scored.valid) {
      throw new Error(`multi-ron winner ${claim.seatIndex} has no valid yaku`);
    }
    return {
      winnerSeatIndex: claim.seatIndex,
      composition: scored,
      winningTile,
    };
  });

  const [primary, ...additional] = compositions;
  const primaryScored = primary!.composition;

  const additionalRonWinners = additional.map((extra) => ({
    winner: extra.winnerSeatIndex,
    loser: losingSeat,
    winningTile: extra.winningTile,
    han: extra.composition.han,
    fu: extra.composition.fu,
    scoreText: extra.composition.text,
    yaku: extra.composition.yaku,
  }));

  const scoreText = [primaryScored.text, ...additionalRonWinners.map((w) => w.scoreText)].join(
    ' · ',
  );

  return {
    kind: HandEndKind.Ron,
    winner: primary!.winnerSeatIndex,
    loser: losingSeat,
    winningTile,
    scoreDeltas: computeMultiRonSeatDeltas(state, ruleset, compositions),
    han: primaryScored.han,
    fu: primaryScored.fu,
    scoreText,
    yaku: primaryScored.yaku,
    additionalRonWinners: additionalRonWinners.length > 0 ? additionalRonWinners : undefined,
  };
}

export function tryResolveClaimWindow(
  state: KyokuState,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } | null {
  if (state.phase !== KyokuTurnPhase.ClaimWindow || !state.lastDiscard) return null;
  if (!allClaimWindowSeatsResponded(state)) return null;

  const discarder = state.lastDiscard.seat;
  const claims: SeatClaim[] = [];
  for (const seatIndex of nonDiscarderSeats(discarder)) {
    const action = state.claimWindowCalls.get(seatIndex);
    if (action) claims.push({ seatIndex, action });
  }

  if (claims.length === 0) {
    state.turnSeat = nextSeat(discarder);
    state.phase = KyokuTurnPhase.Draw;
    state.lastDiscard = null;
    clearClaimWindowStaging(state);
    return { state };
  }

  const winner = pickClaimWinner(state, claims);
  if (winner.action.kind === GameActionKind.Ron) {
    const ronClaims = ronHeadbumpOrder(discarder, claims);
    if (ronClaims.length > 1) {
      return endHandWithSummary(state, buildMultiRonHandEnd(state, ruleset, ronClaims));
    }
  }

  const wire = gameActionToWire(state.tileCatalog, winner.action);
  const applied = applyPlayerAction(state, winner.seatIndex, wire, ruleset);
  if (applied.error) return applied;
  clearClaimWindowStaging(applied.state);
  return applied;
}

export function applyClaimWindowResponse(
  state: KyokuState,
  seat: SeatIndex,
  action: TileGameAction,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  if (state.phase !== KyokuTurnPhase.ClaimWindow || !state.lastDiscard) {
    return { state, error: 'not in claim window' };
  }
  if (state.lastDiscard.seat === seat) {
    return { state, error: 'discarder cannot respond in claim window' };
  }
  if (claimWindowResponded(state, seat)) {
    return { state, error: 'seat already responded this claim window' };
  }

  if (action.kind === GameActionKind.Pass) {
    state.claimPasses.add(seat);
  } else {
    state.claimWindowCalls.set(seat, action);
  }

  const resolved = tryResolveClaimWindow(state, ruleset);
  if (resolved) return resolved;

  return { state };
}
