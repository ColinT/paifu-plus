import type { KyokuEvent } from './kyoku-event.js';
import { isDealEvent } from './kyoku-event.js';

/** Kyoku log events after the most recent {@link KyokuEventKind.Deal} (excludes that deal). */
export function getKyokuEventsSinceLatestDeal(log: readonly KyokuEvent[]): readonly KyokuEvent[] {
  let latestDealIndex = -1;
  for (let index = 0; index < log.length; index += 1) {
    if (isDealEvent(log[index]!)) {
      latestDealIndex = index;
    }
  }
  if (latestDealIndex < 0) {
    return [];
  }
  return log.slice(latestDealIndex + 1);
}
