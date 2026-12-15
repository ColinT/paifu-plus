import { TileId } from '@paifu/tiles';

export class TileCatalog {
  private readonly wireOrderTileIds: readonly TileId[];

  constructor(definitionTileIds: readonly TileId[]) {
    const seen = new Set<TileId>();
    const wireOrderTileIds: TileId[] = [];
    for (const tileId of definitionTileIds) {
      if (seen.has(tileId)) {
        throw new Error(`duplicate tile definition id: ${tileId}`);
      }
      seen.add(tileId);
      wireOrderTileIds.push(tileId);
    }
    this.wireOrderTileIds = wireOrderTileIds;
  }

  get definitionTileIds(): readonly TileId[] {
    return this.wireOrderTileIds;
  }

  /** Throws if `tileId` is not a member of this match's tile catalog. */
  getTileIdInCatalog(tileId: TileId): TileId {
    const index = this.wireOrderTileIds.indexOf(tileId);
    if (index < 0) throw new Error(`unknown tile id: ${tileId}`);
    return this.wireOrderTileIds[index]!;
  }

  compare(left: TileId, right: TileId): number {
    return this.wireOrderTileIds.indexOf(left) - this.wireOrderTileIds.indexOf(right);
  }
}
