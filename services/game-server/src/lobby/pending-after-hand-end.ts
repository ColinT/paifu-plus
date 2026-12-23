import type { HandEndPayment, OriginalSeat } from '@paifu/game-protocol';
import type { KyokuEvent } from '@paifu/riichi-core';

export type PendingAfterHandEnd = {
  readonly nextKyokuEvents: readonly KyokuEvent[];
  readonly isMatchEnded: boolean;
  readonly matchEndPayments: readonly HandEndPayment[];
  readonly dismissedOriginalSeats: readonly OriginalSeat[];
};
