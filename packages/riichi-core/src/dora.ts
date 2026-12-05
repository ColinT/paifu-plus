import type { ScoringTile } from './scoring/scoring-tile.js';
import { fourPlayerStandardDoraSuccessor, type TileIdentity } from './tile-identity.js';
import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';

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
  return doraIdentityFromIndicator(identity, scheme);
}

export function doraIdentityFromIndicator(
  indicator: TileIdentity,
  scheme: DoraSchemeId,
): TileIdentity {
  switch (scheme) {
    case DoraScheme.FourPlayerStandard:
      return fourPlayerStandardDoraSuccessor(indicator);
    case DoraScheme.ThreePlayerSanma:
      throw new Error('sanma dora is not implemented yet');
    default: {
      const _exhaustive: never = scheme;
      return _exhaustive;
    }
  }
}
