import type { KyokuState } from '../kyoku-state.js';
import { drawFromWall } from '../wall.js';
import { sortHand } from '../wall.js';
import type { RiichiRulesetPolicy } from '../ruleset-policy.js';
import type { SeatIndex } from '../seat.js';

/** Draw for the current seat when phase is `draw`, or end on wall exhaustion. */
export function advanceDrawPhase(state: KyokuState, ruleset: RiichiRulesetPolicy): KyokuState {
  if (state.phase !== 'draw' || state.turnSeat === null) return state;
  if (state.wall.length === 0) {
    const summary = ruleset.scoreExhaustiveDraw(state);
    for (let seatIndex = 0; seatIndex < 4; seatIndex++) {
      state.players[seatIndex as SeatIndex].score += summary.scoreDeltas[seatIndex];
    }
    state.handEnd = summary;
    state.phase = 'ended';
    return state;
  }
  const seat = state.turnSeat;
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const drawn = draw.drawn[0]!;
  const player = state.players[seat];
  player.concealed.push(drawn);
  sortHand(player.concealed);
  player.lastDrawnTile = drawn;
  state.phase = 'discard';
  return state;
}
