import type { TileId } from '@paifu/tiles';
import type { OriginalSeat } from './seats/original-seat.js';
import type { PondDiscard } from './discard-pond.js';
import type { PlayerOpenMeld } from './player-open-meld.js';

export interface PlayerState {
  readonly originalSeat: OriginalSeat;
  playerId: string;
  displayName: string;
  score: number;
  concealed: TileId[];
  melds: PlayerOpenMeld[];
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
