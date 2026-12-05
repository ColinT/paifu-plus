import {
  MeldKind,
  type AnkanMeldPublic,
  type MeldPublic,
  type OpenMeldPublic,
} from '@paifu/game-protocol';
import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';

export { MeldKind } from '@paifu/game-protocol';

/** Open meld in engine state (includes which tile was called from discard). */
export type OpenMeld = OpenMeldPublic & {
  readonly tiles: readonly TileCode[];
  readonly fromSeat: SeatIndex;
  readonly calledTile: TileCode;
};

export type AnkanMeld = AnkanMeldPublic & {
  readonly tiles: readonly TileCode[];
};

export type Meld = OpenMeld | AnkanMeld;

export function meldToPublic(meld: Meld): MeldPublic {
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
