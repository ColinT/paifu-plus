import { MeldKind } from '@paifu/game-protocol';
import type {
  MeldRulesPolicy,
  OpenMeldClaimContext,
  TileCatalog,
  TileId,
  TileIdentity,
} from '@paifu/riichi-core';
import {
  isHonorIdentity,
  suitedIdentity,
  suitedRankOfIdentity,
  suitedSuitOfIdentity,
} from '@paifu/riichi-core';

function countOpenMeldMatches(
  policy: MeldRulesPolicy,
  catalog: TileCatalog,
  concealed: readonly TileId[],
  target: TileId,
): number {
  let matchCount = 0;
  for (const handTile of concealed) {
    if (policy.openMeldTilesMatch(catalog, handTile, target)) matchCount++;
  }
  return matchCount;
}

function findTwoTilesForIdentities(
  catalog: TileCatalog,
  concealed: readonly TileId[],
  identityA: TileIdentity,
  identityB: TileIdentity,
): [TileId, TileId] | null {
  const firstTile = concealed.find((handTile) => catalog.tileIdentity(handTile) === identityA);
  const secondTile = concealed.find(
    (handTile) => catalog.tileIdentity(handTile) === identityB && handTile !== firstTile,
  );
  if (firstTile === undefined || secondTile === undefined) return null;
  return [firstTile, secondTile];
}

function chiPairsStandard(context: OpenMeldClaimContext): readonly (readonly [TileId, TileId])[] {
  const { catalog, concealed, called } = context;
  const calledIdentity = catalog.tileIdentity(called);
  if (isHonorIdentity(calledIdentity)) return [];
  const suit = suitedSuitOfIdentity(calledIdentity);
  const calledRank = suitedRankOfIdentity(calledIdentity);
  if (suit === null || calledRank === null) return [];

  const options: [TileId, TileId][] = [];
  const tryRankPair = (leftRank: number, rightRank: number) => {
    const pair = findTwoTilesForIdentities(
      catalog,
      concealed,
      suitedIdentity(suit, leftRank),
      suitedIdentity(suit, rightRank),
    );
    if (pair) options.push(pair);
  };
  if (calledRank >= 3) tryRankPair(calledRank - 2, calledRank - 1);
  if (calledRank >= 2 && calledRank <= 8) tryRankPair(calledRank - 1, calledRank + 1);
  if (calledRank <= 7) tryRankPair(calledRank + 1, calledRank + 2);
  return options;
}

/** Ladder / standard riichi: open melds match on scoring identity (aka five ≡ plain five). */
export const standardRiichiMeldRules: MeldRulesPolicy = {
  openMeldTilesMatch(catalog, left, right) {
    return catalog.sameIdentity(left, right);
  },

  chiPairs: chiPairsStandard,

  isChi(context, fromHand) {
    return chiPairsStandard(context).some(
      (pair) =>
        (pair[0] === fromHand[0] && pair[1] === fromHand[1]) ||
        (pair[0] === fromHand[1] && pair[1] === fromHand[0]),
    );
  },

  canPon(context) {
    return countOpenMeldMatches(this, context.catalog, context.concealed, context.called) >= 2;
  },

  canDaiminkan(context) {
    return countOpenMeldMatches(this, context.catalog, context.concealed, context.called) === 3;
  },

  ankanCandidateTiles(catalog, concealed) {
    const representativeByIdentity = new Map<TileIdentity, TileId>();
    for (const handTile of concealed) {
      representativeByIdentity.set(catalog.tileIdentity(handTile), handTile);
    }
    const out: TileId[] = [];
    for (const [identity, representative] of representativeByIdentity) {
      const tileCount = concealed.filter(
        (handTile) => catalog.tileIdentity(handTile) === identity,
      ).length;
      if (tileCount === 4) out.push(representative);
    }
    return out;
  },

  canAnkan(catalog, concealed, tile) {
    const identity = catalog.tileIdentity(tile);
    return concealed.filter((handTile) => catalog.tileIdentity(handTile) === identity).length >= 4;
  },

  kakanCandidateTiles(catalog, concealed, melds) {
    const out: TileId[] = [];
    for (const meld of melds) {
      if (meld.kind !== MeldKind.Pon) continue;
      const ponTile = meld.tiles[0]!;
      const extra = concealed.find((handTile) =>
        this.openMeldTilesMatch(catalog, handTile, ponTile),
      );
      if (extra !== undefined) out.push(extra);
    }
    return out;
  },
};
