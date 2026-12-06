import type { KyokuState } from '../kyoku-state.js';
import type { MatchRecord } from '../match-log/match-record.js';
import type { OriginalSeat } from '../seats/original-seat.js';
import type { SeatIndex } from '../seat.js';
import type { TileId } from '../tile-definition.js';

/** Input for ruleset-owned win scoring: log authority plus agari parameters. */
export interface AgariScoreRequest {
  readonly record?: MatchRecord;
  readonly state?: KyokuState;
  readonly winner: SeatIndex | OriginalSeat;
  readonly isTsumo: boolean;
  readonly winningTile: TileId;
}
