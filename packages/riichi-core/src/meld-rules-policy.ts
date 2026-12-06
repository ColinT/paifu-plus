import type { TileCatalog } from './tile-catalog.js';
import type { TileId } from './tile-definition.js';
import type { DeclaredMeld } from './meld.js';

/** Open meld from another seat's discard (chi / pon / daiminkan). */
export interface OpenMeldClaimContext {
  readonly catalog: TileCatalog;
  readonly concealed: readonly TileId[];
  readonly called: TileId;
}

/**
 * Ruleset-owned meld legality. Engine calls these hooks; shared presets live in `@paifu/rulesets`.
 */
export interface MeldRulesPolicy {
  /** Same physical group for pon, kan, and matching a discard (e.g. aka five + plain five when rules allow). */
  openMeldTilesMatch(catalog: TileCatalog, left: TileId, right: TileId): boolean;

  chiPairs(context: OpenMeldClaimContext): readonly (readonly [TileId, TileId])[];
  isChi(context: OpenMeldClaimContext, fromHand: readonly [TileId, TileId]): boolean;

  canPon(context: OpenMeldClaimContext): boolean;
  canDaiminkan(context: OpenMeldClaimContext): boolean;

  ankanCandidateTiles(catalog: TileCatalog, concealed: readonly TileId[]): readonly TileId[];
  canAnkan(catalog: TileCatalog, concealed: readonly TileId[], tile: TileId): boolean;

  kakanCandidateTiles(
    catalog: TileCatalog,
    concealed: readonly TileId[],
    melds: readonly DeclaredMeld[],
  ): readonly TileId[];
}
