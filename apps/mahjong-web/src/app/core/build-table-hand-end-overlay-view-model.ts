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
  type HandEndWinReveal,
  type MatchSnapshot,
  type MatchSnapshotHandShown,
  type OccupiedSnapshotSeatState,
  type OriginalSeat,
} from '@paifu/game-protocol';
import {
  TableHandEndOverlayKind,
  TableHandEndOverlayStepPresentationKind,
  TableHandEndWinHandSegmentKind,
  type TableHandEndNetRowViewModel,
  type TableHandEndOverlayViewModel,
  type TableHandEndPaymentRowViewModel,
  type TableHandEndScoringStepViewModel,
  type TableHandEndSettlementStepViewModel,
  type TableHandEndWinHandSegmentViewModel,
} from '@paifu/playcanvas-table';
import {
  getOpenCallTilePlacementModeForRulesetId,
  getSeatCountForRulesetId,
} from '@paifu/rulesets';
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
import { getHandEndWinHandSegments } from './get-hand-end-win-hand-segments.js';
import { HandEndWinHandSegmentKind } from './hand-end-win-hand-segment-kind.js';
import { mapMeldPreviewSlotsToTableViewModel } from './map-meld-preview-slot-to-table-view-model.js';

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

function buildRyuukyokuSummaryLines(
  handEnd: Extract<HandEnd, { kind: HandEndKind.Ryuukyoku }>,
  matchHand: MatchSnapshotHandShown,
  occupiedSeats: readonly OccupiedSnapshotSeatState[],
): readonly string[] {
  const lines = ['Exhaustive draw'];
  if (handEnd.tenpaiSeats.length > 0) {
    const tenpaiNames = handEnd.tenpaiSeats
      .map((seat) => getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, seat))
      .join(', ');
    lines.push(`Tenpai: ${tenpaiNames}`);
  }
  return lines;
}

function mapWinHandSegmentsToViewModel(
  snapshot: MatchSnapshot,
  reveal: HandEndWinReveal,
): readonly TableHandEndWinHandSegmentViewModel[] {
  const openCallTilePlacementMode = getOpenCallTilePlacementModeForRulesetId(snapshot.rulesetId);
  return getHandEndWinHandSegments(reveal, openCallTilePlacementMode).map((segment) => {
    if (segment.kind === HandEndWinHandSegmentKind.Concealed) {
      return {
        kind: TableHandEndWinHandSegmentKind.Concealed,
        tileIds: segment.tileIds,
      };
    }
    if (segment.kind === HandEndWinHandSegmentKind.OpenMeld) {
      return {
        kind: TableHandEndWinHandSegmentKind.OpenMeld,
        meldPreviewSlots: mapMeldPreviewSlotsToTableViewModel(segment.previewSlots),
      };
    }
    return {
      kind: TableHandEndWinHandSegmentKind.WinningTile,
      tileId: segment.tileId,
    };
  });
}

function buildScoringStepViewModel(options: {
  readonly handEnd: HandEnd;
  readonly matchHand: MatchSnapshotHandShown;
  readonly snapshot: MatchSnapshot;
  readonly occupiedSeats: readonly OccupiedSnapshotSeatState[];
  readonly stepIndex: number;
}): TableHandEndScoringStepViewModel | undefined {
  const { handEnd, matchHand, snapshot, occupiedSeats, stepIndex } = options;
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    return undefined;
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
    return undefined;
  }
  const summaryLines = [
    `${getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, scoringStep.winner)} · ${getHandEndAgariWinKindLabel(scoringStep)}`,
    scoringStep.scoreText,
  ];
  const yakuLines = scoringStep.yaku.map(
    (line) => `${getYakuRomanizedName(line.yaku)} (${line.han})`,
  );
  const winReveal = scoringStep.winReveal;
  const endedKyoku = matchHand.kyoku.phase === KyokuTurnPhase.Ended ? matchHand.kyoku : undefined;
  return {
    summaryLines,
    winHandSegments:
      winReveal === undefined ? [] : mapWinHandSegmentsToViewModel(snapshot, winReveal),
    doraIndicatorTileIds: endedKyoku?.doraIndicatorTileIds ?? [],
    uraIndicatorTileIds: endedKyoku?.uraIndicatorTileIds ?? [],
    yakuLines,
  };
}

function buildSettlementStepViewModel(options: {
  readonly handEnd: HandEnd;
  readonly matchHand: MatchSnapshotHandShown;
  readonly snapshot: MatchSnapshot;
  readonly occupiedSeats: readonly OccupiedSnapshotSeatState[];
}): TableHandEndSettlementStepViewModel {
  const { handEnd, matchHand, occupiedSeats, snapshot } = options;
  const paymentRows: TableHandEndPaymentRowViewModel[] = handEnd.payments.map((payment) => ({
    kindLabel: getHandEndPaymentKindLabel(payment.kind),
    fromLabel: getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.from),
    toLabel: getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.to),
    pointsLabel: formatScorePoints(payment.points),
  }));
  const review = snapshot.handEndReview;
  if (review !== undefined) {
    for (const payment of review.matchEndPayments) {
      paymentRows.push({
        kindLabel: getHandEndPaymentKindLabel(payment.kind),
        fromLabel: getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.from),
        toLabel: getHandEndPaymentPartyDisplayLabel(occupiedSeats, matchHand, payment.to),
        pointsLabel: formatScorePoints(payment.points),
      });
    }
  }
  const byOriginalSeat = new Map(
    occupiedSeats.map((seat) => [seat.player.originalSeat, seat] as const),
  );
  const netRows: TableHandEndNetRowViewModel[] = [];
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const seat = byOriginalSeat.get(originalSeat);
    if (seat === undefined) {
      continue;
    }
    const delta = getSeatScoreDeltaForOriginalSeat(handEnd, originalSeat);
    const before = seat.player.score - delta;
    netRows.push({
      nameLabel: getHandEndSeatPrefixedDisplayName(occupiedSeats, matchHand, originalSeat),
      beforeLabel: formatScorePoints(before),
      deltaLabel: formatScoreDelta(delta),
      afterLabel: formatScorePoints(seat.player.score),
      isDeltaPositive: delta > 0,
      isDeltaNegative: delta < 0,
    });
  }
  return { paymentRows, netRows };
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

  const stepPresentation =
    stepKind === HandEndOverlayStepKind.Scoring
      ? TableHandEndOverlayStepPresentationKind.Scoring
      : TableHandEndOverlayStepPresentationKind.Settlement;

  const ryuukyokuSummaryLines =
    handEnd.kind === HandEndKind.Ryuukyoku && stepKind === HandEndOverlayStepKind.Scoring
      ? buildRyuukyokuSummaryLines(handEnd, matchHand, occupiedSeats)
      : undefined;

  const scoringStep =
    stepKind === HandEndOverlayStepKind.Scoring
      ? buildScoringStepViewModel({
          handEnd,
          matchHand,
          snapshot,
          occupiedSeats,
          stepIndex,
        })
      : undefined;

  const settlementStep =
    stepKind === HandEndOverlayStepKind.Settlement
      ? buildSettlementStepViewModel({ handEnd, matchHand, snapshot, occupiedSeats })
      : undefined;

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
      stepPresentation,
      scoringStep,
      settlementStep,
      ryuukyokuSummaryLines,
      advanceButtonLabel,
      isAdvanceButtonShown: false,
      waitingMessage: 'Waiting for other players…',
    };
  }

  return {
    kind: TableHandEndOverlayKind.Shown,
    title,
    stepLabel,
    stepPresentation,
    scoringStep,
    settlementStep,
    ryuukyokuSummaryLines,
    advanceButtonLabel,
    isAdvanceButtonShown: true,
  };
}
