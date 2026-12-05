import { MeldKind, type AnkanMeld, type Meld, type OpenMeld } from '@paifu/game-protocol';
import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';

export { MeldKind, type AnkanMeld, type Meld, type OpenMeld } from '@paifu/game-protocol';

/** Open meld in engine state (includes which tile was called from discard). */
export type OpenDeclaredMeld = OpenMeld & {
  readonly tiles: readonly TileCode[];
  readonly fromSeat: SeatIndex;
  readonly calledTile: TileCode;
};

export type DeclaredAnkanMeld = AnkanMeld & {
  readonly tiles: readonly TileCode[];
};

export type DeclaredMeld = OpenDeclaredMeld | DeclaredAnkanMeld;

export function toMeld(meld: DeclaredMeld): Meld {
  if (meld.kind === MeldKind.Ankan) {
    return { kind: meld.kind, tiles: [...meld.tiles] };
  }
  return { kind: meld.kind, tiles: [...meld.tiles], fromSeat: meld.fromSeat };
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
