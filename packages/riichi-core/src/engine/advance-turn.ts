import { KyokuTurnPhase } from '@paifu/game-protocol';
import type { KyokuState } from '../kyoku-state.js';
import { drawFromWall } from '../wall.js';
import { sortHand } from '../wall.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import type { SeatIndex } from '../seat.js';
import { enterExhaustiveDrawDeclarationPhase } from './exhaustive-draw.js';

/** Draw for the current seat when phase is `draw`, or begin exhaustive-draw declarations on wall exhaustion. */
export function advanceDrawPhase(state: KyokuState, _ruleset: RiichiRuleset): KyokuState {
  if (state.phase !== KyokuTurnPhase.Draw || state.turnSeat === null) return state;
  if (state.wall.length === 0) {
    return enterExhaustiveDrawDeclarationPhase(state);
  }
  const seat = state.turnSeat;
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const drawn = draw.drawn[0]!;
  const player = state.players[seat];
  player.concealed.push(drawn);
  player.concealed = sortHand(state.tileCatalog, player.concealed);
  player.lastDrawnTile = drawn;
  state.phase = KyokuTurnPhase.Discard;
  return state;
}
