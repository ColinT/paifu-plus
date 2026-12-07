import { TileId } from './tile-id.js';

export { TileId };

export class TileCatalog {
  private readonly wireOrder: readonly TileId[];

  constructor(definitionIds: readonly TileId[]) {
    const seen = new Set<TileId>();
    const wireOrder: TileId[] = [];
    for (const tileId of definitionIds) {
      if (seen.has(tileId)) {
        throw new Error(`duplicate tile definition id: ${tileId}`);
      }
      seen.add(tileId);
      wireOrder.push(tileId);
    }
    this.wireOrder = wireOrder;
  }

  get definitionIds(): readonly TileId[] {
    return this.wireOrder;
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
