import {
  HandEndKind,
  type HandEnd,
  type HandEndWinReveal,
  type HandEndYakuLine,
  type OriginalSeat,
} from '@paifu/game-protocol';
import { getHandEndRonWinnersInDealInOrder } from '@paifu/rulesets';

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
  seatCount: number,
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
    return getHandEndRonWinnersInDealInOrder(handEnd, seatCount).map((entry) => ({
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
