import {
  HandEndKind,
  type HandEnd,
  type HandEndRonWinner,
  type OriginalSeat,
} from '@paifu/game-protocol';
import { getOriginalSeatsInTurnOrderAfterSeat } from '@paifu/riichi-core';

export function getHandEndRonWinnersInDealInOrder(
  handEnd: Extract<HandEnd, { kind: HandEndKind.Ron }>,
  seatCount: number,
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

  for (const seat of getOriginalSeatsInTurnOrderAfterSeat(handEnd.loser, seatCount)) {
    const entry = winnerBySeat.get(seat);
    if (entry !== undefined) {
      ordered.push(entry);
      seenWinners.add(entry.winner);
    }
  }

  for (const entry of allWinners) {
    if (!seenWinners.has(entry.winner)) {
      ordered.push(entry);
    }
  }

  return ordered;
}
