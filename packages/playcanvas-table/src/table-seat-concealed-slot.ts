import type { TileId } from '@paifu/game-protocol';
import { ConcealedTileVisibility } from '@paifu/game-protocol';

/** One opponent concealed slot as seen by the local viewer (from `player.concealedTiles`). */
export type TableSeatConcealedSlot =
  | { readonly kind: ConcealedTileVisibility.Hidden }
  | {
      readonly kind: ConcealedTileVisibility.Shown;
      readonly tileId: TileId;
      readonly displayLabel: string;
    };
