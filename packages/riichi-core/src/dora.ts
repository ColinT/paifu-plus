import { SCORING_TILES_ORDERED, type ScoringTile } from './scoring/scoring-tile.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';
import { honorIdentityIndexBase, identity34, type TileIdentity } from './tile-identity.js';

/** How indicator → dora identity successor is computed (yonma vs sanma, house rules). */
export const DoraScheme = {
  FourPlayerStandard: 'four-player-standard',
  /** Sanma uses a different wall and indicator semantics — not interchangeable with yonma. */
  ThreePlayerSanma: 'three-player-sanma',
} as const;

export type DoraSchemeId = (typeof DoraScheme)[keyof typeof DoraScheme];

export function doraScoringTileFromIndicator(
  catalog: TileCatalog,
  indicator: TileId,
  scheme: DoraSchemeId,
): ScoringTile {
  const identity = catalog.definition(indicator).identity;
  const index = doraIdentity34FromIndicator(identity, scheme);
  return SCORING_TILES_ORDERED[index]!;
}

function doraIdentity34FromIndicator(indicator: TileIdentity, scheme: DoraSchemeId): number {
  switch (scheme) {
    case DoraScheme.FourPlayerStandard:
      return fourPlayerStandardDoraSuccessor(identity34(indicator));
    case DoraScheme.ThreePlayerSanma:
      throw new Error('sanma dora is not implemented yet');
    default: {
      const _exhaustive: never = scheme;
      return _exhaustive;
    }
  }
}

function fourPlayerStandardDoraSuccessor(indicatorIndex: number): number {
  const honorBase = honorIdentityIndexBase();
  if (indicatorIndex >= honorBase) {
    const honorOffset = indicatorIndex - honorBase;
    if (honorOffset <= 3) return honorBase + ((honorOffset + 1) % 4);
    return honorBase + 4 + ((honorOffset - 4 + 1) % 3);
  }
  const suit = Math.floor(indicatorIndex / 9);
  const rank = indicatorIndex % 9;
  return suit * 9 + ((rank + 1) % 9);
}
