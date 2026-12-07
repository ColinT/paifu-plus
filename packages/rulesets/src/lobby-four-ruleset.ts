import { isAllOccupiedAndReady, type LobbyRuleset } from './lobby-ruleset.js';
import { RulesetId } from './ruleset-id.js';

/** Standard four-seat lobby: match may start when every seat is filled and ready. */
export const lobbyFourRuleset: LobbyRuleset = {
  id: RulesetId.LobbyFour,
  displayName: 'Four-player lobby',
  seatCount: 4,
  isReadyToStart(seats) {
    if (seats.length !== this.seatCount) return false;
    return isAllOccupiedAndReady(seats);
  },
};
