import {
  HandEndKind,
  HandEndPaymentParticipant,
  MatchGamePhase,
  MatchSnapshotHandKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  KyokuTurnPhase,
  getSeatWindForOriginalSeat,
  getWindCompassLetter,
  getYakuRomanizedName,
  type HandEnd,
  type HandEndPaymentParty,
  type MatchSnapshot,
  type MatchSnapshotHandShown,
  type OccupiedSnapshotSeatState,
  type OriginalSeat,
} from '@paifu/game-protocol';
import {
  TableHandEndOverlayKind,
  type TableHandEndOverlayViewModel,
} from '@paifu/playcanvas-table';
import { getSeatCountForRulesetId } from '@paifu/rulesets';
import { originalSeatOrdinal } from '@paifu/riichi-core';
import {
  getHandEndAgariScoringSteps,
  getHandEndAgariWinKindLabel,
} from './get-hand-end-agari-scoring-steps.js';
import { getHandEndPaymentKindLabel } from './get-hand-end-payment-kind-label.js';
import {
  getHandEndOverlayPaginationState,
  getHandEndOverlayStepIndexFromPagination,
  type HandEndOverlayPaginationState,
} from './hand-end-overlay-pagination.js';
import {
  getHandEndOverlaySessionIdentity,
  type HandEndOverlaySessionIdentity,
} from './hand-end-overlay-session-identity.js';
import { HandEndOverlayStepKind } from './hand-end-overlay-step-kind.js';
import { HandViewKind, RoomLinkKind, type RoomLinkState } from './game-room-link-state.js';

function formatScorePoints(score: number): string {
  return score.toLocaleString('en-US');
}

function formatScoreDelta(delta: number): string {
  if (delta > 0) {
    return `+${delta}`;
  }
  return String(delta);
}

function getDisplayNameForOriginalSeat(
  seats: readonly OccupiedSnapshotSeatState[],
  originalSeat: OriginalSeat,
): string {
  const seat = seats.find((entry) => entry.player.originalSeat === originalSeat);
  return seat?.player.displayName ?? originalSeat;
}

function getHandEndSeatPrefixedDisplayName(
  seats: readonly OccupiedSnapshotSeatState[],
  matchHand: MatchSnapshotHandShown,
  originalSeat: OriginalSeat,
): string {
  const displayName = getDisplayNameForOriginalSeat(seats, originalSeat);
  const seatWind = getSeatWindForOriginalSeat(originalSeat, matchHand.kyoku.dealerOriginalSeat);
  return `(${getWindCompassLetter(seatWind)}) ${displayName}`;
}

function getHandEndPaymentPartyDisplayLabel(
  seats: readonly OccupiedSnapshotSeatState[],
  matchHand: MatchSnapshotHandShown,
  party: HandEndPaymentParty,
): string {
  if (party === HandEndPaymentParticipant.Bank) {
    return 'Table';
  }
  return getHandEndSeatPrefixedDisplayName(seats, matchHand, party);
}

function getSeatScoreDeltaForOriginalSeat(handEnd: HandEnd, originalSeat: OriginalSeat): number {
  return handEnd.scoreDeltas[originalSeatOrdinal(originalSeat)];
}

function buildScoringBodyLines(options: {
  readonly handEnd: HandEnd;
  readonly matchHand: MatchSnapshotHandShown;
  readonly snapshot: MatchSnapshot;
  readonly occupiedSeats: readonly OccupiedSnapshotSeatState[];
  readonly stepIndex: number;
}): readonly string[] {
  const { handEnd, matchHand, snapshot, occupiedSeats, stepIndex } = options;
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    const lines = ['Exhaustive draw'];
    if (handEnd.tenpaiSeats.length > 0) {
      const tenpaiNames = handEnd.tenpaiSeats
        .map((seat) => getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, seat))
        .join(', ');
      lines.push(`Tenpai: ${tenpaiNames}`);
    }
    return lines;
  }

  const seatCount = getSeatCountForRulesetId(snapshot.rulesetId);
  const scoringSteps = getHandEndAgariScoringSteps(
    handEnd,
    matchHand.kyoku.dealerOriginalSeat,
    handEnd.winReveals,
    seatCount,
  );
  const scoringStep = scoringSteps[stepIndex];
  if (scoringStep === undefined) {
    return [];
  }

  const lines: string[] = [
    `${getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, scoringStep.winner)} · ${getHandEndAgariWinKindLabel(scoringStep)}`,
    scoringStep.scoreText,
  ];
  for (const line of scoringStep.yaku) {
    lines.push(`${getYakuRomanizedName(line.yaku)} (${line.han})`);
  }
  return lines;
}

function buildSettlementBodyLines(options: {
  readonly handEnd: HandEnd;
  readonly matchHand: MatchSnapshotHandShown;
  readonly snapshot: MatchSnapshot;
  readonly occupiedSeats: readonly OccupiedSnapshotSeatState[];
}): readonly string[] {
  const { handEnd, matchHand, occupiedSeats, snapshot } = options;
  const lines: string[] = ['Payments'];
  for (const payment of handEnd.payments) {
    lines.push(
      `${getHandEndPaymentKindLabel(payment.kind)} · ${getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.from)} → ${getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.to)} · ${formatScorePoints(payment.points)}`,
    );
  }
  const review = snapshot.handEndReview;
  if (review !== undefined) {
    for (const payment of review.matchEndPayments) {
      lines.push(
        `${getHandEndPaymentKindLabel(payment.kind)} · ${getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.from)} → ${getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.to)} · ${formatScorePoints(payment.points)}`,
      );
    }
  }
  lines.push('');
  lines.push('Net');
  const byOriginalSeat = new Map(
    occupiedSeats.map((seat) => [seat.player.originalSeat, seat] as const),
  );
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const seat = byOriginalSeat.get(originalSeat);
    if (seat === undefined) {
      continue;
    }
    const delta = getSeatScoreDeltaForOriginalSeat(handEnd, originalSeat);
    const before = seat.player.score - delta;
    lines.push(
      `${getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, originalSeat)} · ${formatScorePoints(before)} → ${formatScoreDelta(delta)} → ${formatScorePoints(seat.player.score)}`,
    );
  }
  return lines;
}

export function buildTableHandEndOverlayViewModel(options: {
  readonly roomLink: RoomLinkState;
  readonly userPagination: HandEndOverlayPaginationState;
}): TableHandEndOverlayViewModel {
  const link = options.roomLink;
  if (
    link.kind !== RoomLinkKind.Linked ||
    link.room.gamePhase !== MatchGamePhase.HandEnd ||
    link.hand.kind !== HandViewKind.Shown
  ) {
    return { kind: TableHandEndOverlayKind.Hidden };
  }
  const snapshot = link.hand.snapshot;
  if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
    return { kind: TableHandEndOverlayKind.Hidden };
  }
  const matchHand = snapshot.hand;
  if (matchHand.kyoku.phase !== KyokuTurnPhase.Ended) {
    return { kind: TableHandEndOverlayKind.Hidden };
  }
  const handEnd = matchHand.kyoku.handEnd;
  const occupiedSeats = snapshot.seats.filter(
    (seat): seat is OccupiedSnapshotSeatState => seat.occupied,
  );

  const sessionIdentity: HandEndOverlaySessionIdentity = getHandEndOverlaySessionIdentity(handEnd);
  const pagination = getHandEndOverlayPaginationState(sessionIdentity, options.userPagination);
  const stepIndex = getHandEndOverlayStepIndexFromPagination(pagination);

  const seatCount = getSeatCountForRulesetId(snapshot.rulesetId);
  const scoringSteps =
    handEnd.kind === HandEndKind.Tsumo || handEnd.kind === HandEndKind.Ron
      ? getHandEndAgariScoringSteps(
          handEnd,
          matchHand.kyoku.dealerOriginalSeat,
          handEnd.winReveals,
          seatCount,
        )
      : [];

  const stepCount = handEnd.kind === HandEndKind.Ryuukyoku ? 2 : scoringSteps.length + 1;
  const stepKind =
    handEnd.kind === HandEndKind.Ryuukyoku
      ? stepIndex === 0
        ? HandEndOverlayStepKind.Scoring
        : HandEndOverlayStepKind.Settlement
      : stepIndex < scoringSteps.length
        ? HandEndOverlayStepKind.Scoring
        : HandEndOverlayStepKind.Settlement;

  const isMatchEnd = snapshot.handEndReview?.isMatchEnded === true;
  const title = isMatchEnd ? 'Match over' : 'Hand over';
  const stepLabel = stepCount > 1 ? `Step ${stepIndex + 1} of ${stepCount}` : undefined;

  const bodyLines =
    stepKind === HandEndOverlayStepKind.Scoring
      ? buildScoringBodyLines({
          handEnd,
          matchHand,
          snapshot,
          occupiedSeats,
          stepIndex,
        })
      : buildSettlementBodyLines({ handEnd, matchHand, snapshot, occupiedSeats });

  const review = snapshot.handEndReview;
  const selfSeat = matchHand.selfOriginalSeat;
  const isDismissedBySelf =
    review !== undefined && review.dismissedOriginalSeats.includes(selfSeat);
  const isOnLastStep = stepIndex >= stepCount - 1;
  const advanceButtonLabel = isOnLastStep ? (isMatchEnd ? 'Continue to room' : 'Continue') : 'Next';

  if (isDismissedBySelf) {
    return {
      kind: TableHandEndOverlayKind.Shown,
      title,
      stepLabel,
      bodyLines,
      advanceButtonLabel,
      isAdvanceButtonShown: false,
      waitingMessage: 'Waiting for other players…',
    };
  }

  return {
    kind: TableHandEndOverlayKind.Shown,
    title,
    stepLabel,
    bodyLines,
    advanceButtonLabel,
    isAdvanceButtonShown: true,
  };
}
