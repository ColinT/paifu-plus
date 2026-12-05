import type { TileCode } from './tiles.js';
import type { SeatIndex } from './seat.js';
import type { DeclaredMeld } from './meld.js';
import type { PondDiscard } from './discard-pond.js';

export interface PlayerState {
  readonly seat: SeatIndex;
  playerId: string;
  displayName: string;
  score: number;
  concealed: TileCode[];
  melds: DeclaredMeld[];
  discards: PondDiscard[];
  /** Tile just drawn (or rinshan); cleared after discard. */
  lastDrawnTile: TileCode | null;
  riichi: boolean;
  riichiDeclaredThisTurn: boolean;
  ippatsu: boolean;
  /** Locked after first discard once menzen path matters. */
  menzen: boolean;
}
