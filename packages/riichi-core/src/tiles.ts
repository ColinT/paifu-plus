/**
 * Physical tiles are {@link TileId} keys into a per-match {@link TileCatalog}.
 * Scoring uses {@link TileIdentity} (34-type space) via the catalog — not tenhou numeric codes.
 */

export type { TileDefinition, TileId, TileVariant } from './tile-definition.js';
export type { Honor, Suit, TileIdentity } from './tile-identity.js';
export {
  HONOR,
  MAN,
  PIN,
  SOU,
  canSequenceAtIndex,
  honorIdentity,
  identitiesEqual,
  identity34,
  isHonorIndex,
  isTerminal,
  isTerminalOrHonor,
  suitedIdentity,
  suitOfIndex,
} from './tile-identity.js';
export { DoraScheme, type DoraSchemeId, doraIdentity34FromIndicator } from './dora.js';
export {
  TileCatalog,
  buildRiichiTileMultiset,
  honorDefinition,
  standardHonorId,
  standardRiichiTileDefinitions,
  standardSuitedId,
  suitedDefinition,
} from './tile-catalog.js';
export { tileToWire, tileFromWire, wireTiles, wireTile } from './wire-tile.js';
