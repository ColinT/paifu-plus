import type { PlayerRiichiDeclaration } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { OriginalSeat } from './seats/original-seat.js';
import type { PondDiscard } from './discard-pond.js';
import type { PlayerOpenMeld } from './player-open-meld.js';

export interface PlayerState {
  readonly originalSeat: OriginalSeat;
  playerId: string;
  displayName: string;
  score: number;
  concealedTileIds: TileId[];
  melds: PlayerOpenMeld[];
  discards: PondDiscard[];
  /** Tile just drawn (or rinshan); cleared after discard. */
  lastDrawnTile: TileId | null;
  riichiDeclaration: PlayerRiichiDeclaration;
}
