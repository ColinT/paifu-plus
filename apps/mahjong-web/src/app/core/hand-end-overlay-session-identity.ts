import { HandEndKind, type HandEnd, type OriginalSeat } from '@paifu/game-protocol';

export type HandEndOverlaySessionIdentity =
  | {
      readonly kind: HandEndKind.Ryuukyoku;
      readonly tenpaiOriginalSeats: readonly OriginalSeat[];
    }
  | {
      readonly kind: HandEndKind.Tsumo;
      readonly winnerOriginalSeat: OriginalSeat;
    }
  | {
      readonly kind: HandEndKind.Ron;
      readonly loserOriginalSeat: OriginalSeat;
      readonly primaryWinnerOriginalSeat: OriginalSeat;
      readonly additionalWinnerOriginalSeats: readonly OriginalSeat[];
    };

export function getHandEndOverlaySessionIdentity(handEnd: HandEnd): HandEndOverlaySessionIdentity {
  if (handEnd.kind === HandEndKind.Ryuukyoku) {
    return {
      kind: HandEndKind.Ryuukyoku,
      tenpaiOriginalSeats: [...handEnd.tenpaiSeats],
    };
  }
  if (handEnd.kind === HandEndKind.Tsumo) {
    return {
      kind: HandEndKind.Tsumo,
      winnerOriginalSeat: handEnd.winner,
    };
  }
  return {
    kind: HandEndKind.Ron,
    loserOriginalSeat: handEnd.loser,
    primaryWinnerOriginalSeat: handEnd.winner,
    additionalWinnerOriginalSeats: handEnd.additionalRonWinners?.map((entry) => entry.winner) ?? [],
  };
}

function isSameOriginalSeatList(
  left: readonly OriginalSeat[],
  right: readonly OriginalSeat[],
): boolean {
  if (left.length !== right.length) {
    return false;
  }
  for (let index = 0; index < left.length; index += 1) {
    if (left[index] !== right[index]) {
      return false;
    }
  }
  return true;
}

export function isSameHandEndOverlaySessionIdentity(
  left: HandEndOverlaySessionIdentity,
  right: HandEndOverlaySessionIdentity,
): boolean {
  if (left.kind !== right.kind) {
    return false;
  }
  switch (left.kind) {
    case HandEndKind.Ryuukyoku:
      return (
        right.kind === HandEndKind.Ryuukyoku &&
        isSameOriginalSeatList(left.tenpaiOriginalSeats, right.tenpaiOriginalSeats)
      );
    case HandEndKind.Tsumo:
      return (
        right.kind === HandEndKind.Tsumo && left.winnerOriginalSeat === right.winnerOriginalSeat
      );
    case HandEndKind.Ron:
      return (
        right.kind === HandEndKind.Ron &&
        left.loserOriginalSeat === right.loserOriginalSeat &&
        left.primaryWinnerOriginalSeat === right.primaryWinnerOriginalSeat &&
        isSameOriginalSeatList(
          left.additionalWinnerOriginalSeats,
          right.additionalWinnerOriginalSeats,
        )
      );
    default: {
      const _exhaustive: never = left;
      throw new Error(`unknown hand-end overlay session identity kind ${String(_exhaustive)}`);
    }
  }
}
