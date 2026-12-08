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

  resolveTileId(tileId: string): TileId {
    const index = this.wireOrder.indexOf(tileId as TileId);
    if (index < 0) throw new Error(`unknown tile id: ${tileId}`);
    return this.wireOrder[index]!;
  }

  compare(left: TileId, right: TileId): number {
    return this.wireOrder.indexOf(left) - this.wireOrder.indexOf(right);
  }
}
