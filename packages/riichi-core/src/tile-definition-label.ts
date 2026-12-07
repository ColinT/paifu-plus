import type { TileCatalog } from './tile-catalog.js';
import type { TileDefinition } from './tile-definition.js';
import { TileIdentity } from './tile-identity.js';

const TILE_IDENTITY_SHORT_LABEL: Readonly<Record<TileIdentity, string>> = {
  [TileIdentity.M1]: '1m',
  [TileIdentity.M2]: '2m',
  [TileIdentity.M3]: '3m',
  [TileIdentity.M4]: '4m',
  [TileIdentity.M5]: '5m',
  [TileIdentity.M6]: '6m',
  [TileIdentity.M7]: '7m',
  [TileIdentity.M8]: '8m',
  [TileIdentity.M9]: '9m',
  [TileIdentity.P1]: '1p',
  [TileIdentity.P2]: '2p',
  [TileIdentity.P3]: '3p',
  [TileIdentity.P4]: '4p',
  [TileIdentity.P5]: '5p',
  [TileIdentity.P6]: '6p',
  [TileIdentity.P7]: '7p',
  [TileIdentity.P8]: '8p',
  [TileIdentity.P9]: '9p',
  [TileIdentity.S1]: '1s',
  [TileIdentity.S2]: '2s',
  [TileIdentity.S3]: '3s',
  [TileIdentity.S4]: '4s',
  [TileIdentity.S5]: '5s',
  [TileIdentity.S6]: '6s',
  [TileIdentity.S7]: '7s',
  [TileIdentity.S8]: '8s',
  [TileIdentity.S9]: '9s',
  [TileIdentity.East]: 'E',
  [TileIdentity.South]: 'S',
  [TileIdentity.West]: 'W',
  [TileIdentity.North]: 'N',
  [TileIdentity.Haku]: 'P',
  [TileIdentity.Hatsu]: 'F',
  [TileIdentity.Chun]: 'C',
};

export function formatTileDefinitionLabel(definition: TileDefinition): string {
  const base = TILE_IDENTITY_SHORT_LABEL[definition.identity];
  if (definition.variant.kind === 'red') {
    return `${base}*`;
  }
  return base;
}

export function getTileCatalogWireLabels(catalog: TileCatalog): string[] {
  return catalog.definitionIds.map((tileId) =>
    formatTileDefinitionLabel(catalog.definition(tileId)),
  );
}
