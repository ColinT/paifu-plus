import {
  latestDealEvent,
  type KyokuEvent,
  type MatchRecord,
  type TileId,
} from '@paifu/riichi-core';

/** Omote indicators from deal + kan reveal events on the kyoku log. */
export function omoteDoraFromLog(
  record: MatchRecord,
  log?: readonly KyokuEvent[],
): readonly TileId[] {
  const events = log ?? record.kyokuLog;
  const deal = latestDealEvent(events);
  if (!deal) return [];
  const indicators = [...deal.doraIndicators];
  for (const event of events) {
    if (event.kind === 'doraRevealed') {
      indicators.push(event.tile);
    }
  }
  return indicators;
}

export function uraDoraFromLog(
  record: MatchRecord,
  riichiDeclared: boolean,
  log?: readonly KyokuEvent[],
): readonly TileId[] {
  if (!riichiDeclared) return [];
  const events = log ?? record.kyokuLog;
  const deal = latestDealEvent(events);
  if (!deal) return [];
  const indicators = [...deal.uraIndicators];
  for (const event of events) {
    if (event.kind === 'uraRevealed') {
      indicators.push(event.tile);
    }
  }
  return indicators;
}
