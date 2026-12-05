import type { TileId } from './tile-definition.js';
import type { SeatIndex } from './seat.js';
import type { DeclaredMeld } from './meld.js';
import type { PondDiscard } from './discard-pond.js';

export interface PlayerState {
  readonly seat: SeatIndex;
  playerId: string;
  displayName: string;
  score: number;
  concealed: TileId[];
  melds: DeclaredMeld[];
  discards: PondDiscard[];
  /** Tile just drawn (or rinshan); cleared after discard. */
  lastDrawnTile: TileId | null;
  riichi: boolean;
  /** Riichi declared while not menzen (open hand). */
  openRiichi: boolean;
  riichiDeclaredThisTurn: boolean;
  ippatsu: boolean;
  /** Locked after first discard once menzen path matters. */
  menzen: boolean;
}
