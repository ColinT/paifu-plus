import type { MatchRuleset } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import { AgariStandardWaitKind } from './agari-standard-wait-kind.js';
import { getCanonicalTileIdsForNumberedSuit, getNumberedSuitsInOrder } from './numbered-suit.js';

function getNumberedTileRank(canonicalTileId: TileId): number | null {
  for (const suit of getNumberedSuitsInOrder()) {
    const index = getCanonicalTileIdsForNumberedSuit(suit).indexOf(canonicalTileId);
    if (index >= 0) {
      return index + 1;
    }
  }
  return null;
}

function getSequenceWaitKindForWinningTile(
  ruleset: MatchRuleset,
  sequenceTileIds: readonly TileId[],
  winningCanonicalTileId: TileId,
): AgariStandardWaitKind | null {
  const sortedTileIds = sequenceTileIds
    .map((tileId) => ruleset.getAgariCanonicalTileId(tileId))
    .slice()
    .sort((left, right) => left.localeCompare(right));
  const winIndex = sortedTileIds.indexOf(winningCanonicalTileId);
  if (winIndex < 0) {
    return null;
  }
  if (winIndex === 1) {
    return AgariStandardWaitKind.Kanchan;
  }
  const rank = getNumberedTileRank(winningCanonicalTileId);
  if (rank === null) {
    return AgariStandardWaitKind.Ryanmen;
  }
  if (winIndex === 0 && rank === 7) {
    return AgariStandardWaitKind.Penchan;
  }
  if (winIndex === 2 && rank === 3) {
    return AgariStandardWaitKind.Penchan;
  }
  return AgariStandardWaitKind.Ryanmen;
}

export function getStandardWaitKindForInterpretation(
  ruleset: MatchRuleset,
  interpretation: StandardAgariInterpretation,
  winningTileId: TileId,
): AgariStandardWaitKind {
  const winningCanonicalTileId = ruleset.getAgariCanonicalTileId(winningTileId);
  const pairCanonicalTileId = ruleset.getAgariCanonicalTileId(interpretation.pairTileId);
  if (winningCanonicalTileId === pairCanonicalTileId) {
    return AgariStandardWaitKind.Tanki;
  }

  const meldGroups = [...interpretation.openMeldGroups, ...interpretation.concealedMeldGroups];
  for (const group of meldGroups) {
    if (group.kind === AgariMeldGroupKind.Sequence) {
      const sequenceWait = getSequenceWaitKindForWinningTile(
        ruleset,
        group.tileIds,
        winningCanonicalTileId,
      );
      if (sequenceWait !== null) {
        return sequenceWait;
      }
    }
    if (group.kind === AgariMeldGroupKind.Triplet) {
      const tripletCanonical = ruleset.getAgariCanonicalTileId(group.tileIds[0] ?? winningTileId);
      if (
        tripletCanonical === winningCanonicalTileId &&
        pairCanonicalTileId !== winningCanonicalTileId
      ) {
        return AgariStandardWaitKind.Shanpon;
      }
    }
  }

  return AgariStandardWaitKind.Tanki;
}
