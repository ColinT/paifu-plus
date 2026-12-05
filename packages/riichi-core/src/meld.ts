import { MeldKind, type AnkanMeld, type Meld, type OpenMeld } from '@paifu/game-protocol';
import type { TileId } from './tile-definition.js';
import type { SeatIndex } from './seat.js';
import type { TileCatalog } from './tile-catalog.js';
import { wireTiles } from './wire-tile.js';

export { MeldKind, type AnkanMeld, type Meld, type OpenMeld } from '@paifu/game-protocol';

/** Open meld in engine state (includes which tile was called from discard). */
export type OpenDeclaredMeld = {
  readonly kind: MeldKind.Chi | MeldKind.Pon | MeldKind.Daiminkan | MeldKind.Kakan;
  readonly tiles: readonly TileId[];
  readonly fromSeat: SeatIndex;
  readonly calledTile: TileId;
};

export type DeclaredAnkanMeld = {
  readonly kind: MeldKind.Ankan;
  readonly tiles: readonly TileId[];
};

export type DeclaredMeld = OpenDeclaredMeld | DeclaredAnkanMeld;

export function toMeld(catalog: TileCatalog, meld: DeclaredMeld): Meld {
  const tiles = wireTiles(catalog, meld.tiles);
  if (meld.kind === MeldKind.Ankan) {
    return { kind: meld.kind, tiles };
  }
  return { kind: meld.kind, tiles, fromSeat: meld.fromSeat };
}

export function meldTileCount(kind: MeldKind): number {
  switch (kind) {
    case MeldKind.Chi:
      return 3;
    case MeldKind.Pon:
      return 3;
    case MeldKind.Ankan:
    case MeldKind.Daiminkan:
      return 4;
    case MeldKind.Kakan:
      return 4;
  }
}
