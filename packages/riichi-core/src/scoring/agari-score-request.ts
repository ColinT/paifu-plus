import type { KyokuState } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';

/** Input for ruleset-owned win scoring: full kyoku record plus agari parameters. */
export interface AgariScoreRequest {
  readonly state: KyokuState;
  readonly winner: SeatIndex;
  readonly isTsumo: boolean;
  readonly winningTile: TileId;
}
