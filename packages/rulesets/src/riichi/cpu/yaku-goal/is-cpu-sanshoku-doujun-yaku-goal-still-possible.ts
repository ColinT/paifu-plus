import type { MatchRuleset } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getNumberedSuitSequenceTripleAfter } from '../../agari/agari-canonical-tile-id.js';
import type { CpuOpenHandYakuContext } from './cpu-open-hand-yaku-context.js';
import { getCpuHandCanonicalTileCounts } from './get-cpu-hand-canonical-tile-counts.js';

const SEQUENCE_MAN_START_TILE_IDS: readonly TileId[] = [
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
];

function isSequenceAnchorPossible(counts: Map<TileId, number>, startTileId: TileId): boolean {
  const sequenceTriple = getNumberedSuitSequenceTripleAfter(startTileId);
  if (sequenceTriple === null) {
    return false;
  }
  const [firstTileId, middleTileId, endTileId] = sequenceTriple;
  return (
    (counts.get(firstTileId) ?? 0) >= 1 &&
    (counts.get(middleTileId) ?? 0) >= 1 &&
    (counts.get(endTileId) ?? 0) >= 1
  );
}

function getPinStartForManStart(manStart: TileId): TileId | null {
  switch (manStart) {
    case TileId.Man2:
      return TileId.Pin2;
    case TileId.Man3:
      return TileId.Pin3;
    case TileId.Man4:
      return TileId.Pin4;
    case TileId.Man5:
      return TileId.Pin5;
    case TileId.Man6:
      return TileId.Pin6;
    case TileId.Man7:
      return TileId.Pin7;
    case TileId.Man8:
      return TileId.Pin8;
    default:
      return null;
  }
}

function getSouStartForManStart(manStart: TileId): TileId | null {
  switch (manStart) {
    case TileId.Man2:
      return TileId.Sou2;
    case TileId.Man3:
      return TileId.Sou3;
    case TileId.Man4:
      return TileId.Sou4;
    case TileId.Man5:
      return TileId.Sou5;
    case TileId.Man6:
      return TileId.Sou6;
    case TileId.Man7:
      return TileId.Sou7;
    case TileId.Man8:
      return TileId.Sou8;
    default:
      return null;
  }
}

export function isCpuSanshokuDoujunYakuGoalStillPossible(
  ruleset: MatchRuleset,
  context: CpuOpenHandYakuContext,
): boolean {
  const counts = getCpuHandCanonicalTileCounts(context, ruleset);
  for (const manStart of SEQUENCE_MAN_START_TILE_IDS) {
    const pinStart = getPinStartForManStart(manStart);
    const souStart = getSouStartForManStart(manStart);
    if (pinStart === null || souStart === null) {
      continue;
    }
    if (
      isSequenceAnchorPossible(counts, manStart) &&
      isSequenceAnchorPossible(counts, pinStart) &&
      isSequenceAnchorPossible(counts, souStart)
    ) {
      return true;
    }
  }
  return false;
}
