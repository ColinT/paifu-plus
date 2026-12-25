import type { MatchRuleset, PlayerOpenMeld } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import {
  AGARI_CANONICAL_TILE_IDS_IN_ORDER,
  getNumberedSuitSequenceTripleAfter,
} from './agari-canonical-tile-id.js';
import { buildAgariTileCountsForContext } from './agari-tile-counts.js';
import type { AgariYakuContext } from './agari-yaku-context.js';
import { AgariInterpretationKind } from './agari-interpretation-kind.js';
import type { StandardAgariInterpretation } from './agari-interpretation.js';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';
import type { AgariMeldGroup } from './agari-meld-group.js';
import { getAnkanAgariMeldGroups } from './get-ankan-agari-meld-groups.js';
import { getOpenAgariMeldGroups } from './get-open-agari-meld-groups.js';

function collectConcealedSets(
  counts: Map<TileId, number>,
  setsNeeded: number,
  current: AgariMeldGroup[],
  results: AgariMeldGroup[][],
): void {
  if (setsNeeded === 0) {
    if (
      AGARI_CANONICAL_TILE_IDS_IN_ORDER.every(
        (canonicalTileId) => (counts.get(canonicalTileId) ?? 0) === 0,
      )
    ) {
      results.push([...current]);
    }
    return;
  }
  let pivotTileId: TileId | null = null;
  for (const canonicalTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    if ((counts.get(canonicalTileId) ?? 0) > 0) {
      pivotTileId = canonicalTileId;
      break;
    }
  }
  if (pivotTileId === null) {
    return;
  }

  const pivotCount = counts.get(pivotTileId) ?? 0;
  if (pivotCount >= 3) {
    counts.set(pivotTileId, pivotCount - 3);
    current.push({
      kind: AgariMeldGroupKind.Triplet,
      tileIds: [pivotTileId, pivotTileId, pivotTileId],
    });
    collectConcealedSets(counts, setsNeeded - 1, current, results);
    current.pop();
    counts.set(pivotTileId, pivotCount);
  }

  const sequenceTriple = getNumberedSuitSequenceTripleAfter(pivotTileId);
  if (sequenceTriple !== null) {
    const [, middleTileId, endTileId] = sequenceTriple;
    const middleCount = counts.get(middleTileId) ?? 0;
    const endCount = counts.get(endTileId) ?? 0;
    if (pivotCount > 0 && middleCount > 0 && endCount > 0) {
      counts.set(pivotTileId, pivotCount - 1);
      counts.set(middleTileId, middleCount - 1);
      counts.set(endTileId, endCount - 1);
      current.push({
        kind: AgariMeldGroupKind.Sequence,
        tileIds: [pivotTileId, middleTileId, endTileId],
      });
      collectConcealedSets(counts, setsNeeded - 1, current, results);
      current.pop();
      counts.set(pivotTileId, pivotCount);
      counts.set(middleTileId, middleCount);
      counts.set(endTileId, endCount);
    }
  }
}

function getStandardInterpretationDedupKey(
  openMeldGroups: readonly AgariMeldGroup[],
  pairTileId: TileId,
  concealedMeldGroups: readonly AgariMeldGroup[],
): string {
  function groupKey(group: AgariMeldGroup): string {
    return `${group.kind}:${group.tileIds.join(',')}`;
  }
  const openPart = openMeldGroups.map(groupKey).join('|');
  const concealedPart = concealedMeldGroups.map(groupKey).sort().join('|');
  return `${openPart}::${pairTileId}::${concealedPart}`;
}

export function getStandardAgariInterpretations(
  ruleset: MatchRuleset,
  context: AgariYakuContext,
  agariHandTileIds: readonly TileId[],
): readonly StandardAgariInterpretation[] {
  const melds = context.player.melds;
  const openMeldGroups = getOpenAgariMeldGroups(melds);
  const ankanMeldGroups = getAnkanAgariMeldGroups(melds);
  const fixedMeldCount = openMeldGroups.length + ankanMeldGroups.length;
  const setsNeeded = 4 - fixedMeldCount;
  if (setsNeeded < 0) {
    return [];
  }

  const counts = buildAgariTileCountsForContext(context, ruleset);
  const interpretations: StandardAgariInterpretation[] = [];
  const seenKeys = new Set<string>();

  const working = new Map(counts);
  for (const pairTileId of AGARI_CANONICAL_TILE_IDS_IN_ORDER) {
    const pairCount = working.get(pairTileId) ?? 0;
    if (pairCount < 2) {
      continue;
    }
    working.set(pairTileId, pairCount - 2);
    const concealedResults: AgariMeldGroup[][] = [];
    const scratch = new Map(working);
    collectConcealedSets(scratch, setsNeeded, [], concealedResults);
    for (const concealedMeldGroupsFromHand of concealedResults) {
      const concealedMeldGroups = [...ankanMeldGroups, ...concealedMeldGroupsFromHand];
      const key = getStandardInterpretationDedupKey(
        openMeldGroups,
        pairTileId,
        concealedMeldGroups,
      );
      if (seenKeys.has(key)) {
        continue;
      }
      seenKeys.add(key);
      interpretations.push({
        kind: AgariInterpretationKind.Standard,
        openMeldGroups,
        pairTileId,
        concealedMeldGroups,
        agariHandTileIds,
      });
    }
    working.set(pairTileId, pairCount);
  }

  return interpretations;
}
