import {
  HandEndKind,
  type HandEnd,
  type HandEndRonWinner,
  type HandEndWinReveal,
  type HandEndYakuLine,
  type OriginalSeat,
} from '@paifu/game-protocol';
import { getNextOriginalSeat } from '@paifu/riichi-core';

export type HandEndAgariScoringStep = {
  readonly winner: OriginalSeat;
  readonly winKind: HandEndKind.Tsumo | HandEndKind.Ron;
  readonly isDealerWin: boolean;
  readonly han: number;
  readonly fu: number;
  readonly scoreText: string;
  readonly yaku: readonly HandEndYakuLine[];
  readonly winReveal: HandEndWinReveal | undefined;
};

function getRonWinnerEntriesInDealInOrder(
  handEnd: Extract<HandEnd, { kind: HandEndKind.Ron }>,
): readonly HandEndRonWinner[] {
  const primary: HandEndRonWinner = {
    winner: handEnd.winner,
    losingSeat: handEnd.loser,
    winningTileId: handEnd.winningTileId,
    han: handEnd.han,
    fu: handEnd.fu,
    scoreText: handEnd.scoreText,
    yaku: handEnd.yaku,
  };
  const allWinners = [primary, ...(handEnd.additionalRonWinners ?? [])];
  const winnerBySeat = new Map(allWinners.map((entry) => [entry.winner, entry] as const));
  const ordered: HandEndRonWinner[] = [];
  const seenWinners = new Set<OriginalSeat>();

  let seat = getNextOriginalSeat(handEnd.loser);
  for (let walk = 0; walk < 3; walk++) {
    const entry = winnerBySeat.get(seat);
    if (entry !== undefined) {
      ordered.push(entry);
      seenWinners.add(entry.winner);
    }
    seat = getNextOriginalSeat(seat);
  }

  for (const entry of allWinners) {
    if (!seenWinners.has(entry.winner)) {
      ordered.push(entry);
    }
  }

  return ordered;
}

function getWinRevealForWinner(
  winReveals: readonly HandEndWinReveal[],
  winner: OriginalSeat,
): HandEndWinReveal | undefined {
  return winReveals.find((reveal) => reveal.originalSeat === winner);
}

export function getHandEndAgariScoringSteps(
  handEnd: HandEnd,
  dealerOriginalSeat: OriginalSeat,
  winReveals: readonly HandEndWinReveal[],
): readonly HandEndAgariScoringStep[] {
  if (handEnd.kind === HandEndKind.Tsumo) {
    return [
      {
        winner: handEnd.winner,
        winKind: HandEndKind.Tsumo,
        isDealerWin: handEnd.winner === dealerOriginalSeat,
        han: handEnd.han,
        fu: handEnd.fu,
        scoreText: handEnd.scoreText,
        yaku: handEnd.yaku,
        winReveal: getWinRevealForWinner(winReveals, handEnd.winner),
      },
    ];
  }
  if (handEnd.kind === HandEndKind.Ron) {
    return getRonWinnerEntriesInDealInOrder(handEnd).map((entry) => ({
      winner: entry.winner,
      winKind: HandEndKind.Ron,
      isDealerWin: entry.winner === dealerOriginalSeat,
      han: entry.han,
      fu: entry.fu,
      scoreText: entry.scoreText,
      yaku: entry.yaku,
      winReveal: getWinRevealForWinner(winReveals, entry.winner),
    }));
  }
  return [];
}

export function getHandEndAgariWinKindLabel(step: HandEndAgariScoringStep): string {
  if (step.winKind === HandEndKind.Tsumo) {
    return step.isDealerWin ? 'Dealer tsumo' : 'Non-dealer tsumo';
  }
  return step.isDealerWin ? 'Dealer ron' : 'Non-dealer ron';
}
