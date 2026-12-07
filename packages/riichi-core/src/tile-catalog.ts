import type { TileDefinition } from './tile-definition.js';
import { TileId } from './tile-id.js';

export type { TileDefinition };
export { TileId };

export class TileCatalog {
  private readonly byId = new Map<TileId, TileDefinition>();
  private readonly wireOrder: TileId[] = [];

  constructor(definitions: readonly TileDefinition[]) {
    for (const definition of definitions) {
      if (this.byId.has(definition.id)) {
        throw new Error(`duplicate tile definition id: ${definition.id}`);
      }
      this.byId.set(definition.id, definition);
      this.wireOrder.push(definition.id);
    }
  }

  get definitionIds(): readonly TileId[] {
    return this.wireOrder;
  }

  definition(tileId: TileId): TileDefinition {
    const definition = this.byId.get(tileId);
    if (!definition) throw new Error(`unknown tile id: ${tileId}`);
    return definition;
  }

  wireIndex(tileId: TileId): number {
    const index = this.wireOrder.indexOf(tileId);
    if (index < 0) throw new Error(`tile id not in catalog: ${tileId}`);
    return index;
  }

  fromWireIndex(index: number): TileId {
    const tileId = this.wireOrder[index];
    if (tileId === undefined) throw new Error(`wire tile index out of range: ${index}`);
    return tileId;
  }

  compare(left: TileId, right: TileId): number {
    return this.wireIndex(left) - this.wireIndex(right);
  }
}

export function getTileCatalogWireLabels(catalog: TileCatalog): string[] {
  return catalog.definitionIds.map((tileId) => catalog.definition(tileId).label);
}
