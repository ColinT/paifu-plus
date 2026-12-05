import {
  ExhaustiveDrawDeclarationMode,
  KyokuTurnPhase,
  MatchGamePhase,
  type GameAction,
  type MatchSnapshot,
  type Player,
} from '@paifu/game-protocol';
import { toMeld } from './meld.js';
import { toKyoku } from './to-kyoku.js';
import type { KyokuState } from './kyoku-state.js';
import type { SeatIndex } from './seat.js';
import { getLegalActions } from './engine/riichi-engine.js';
import type { RiichiRulesetPolicy } from './ruleset-policy.js';

export type { MatchSnapshot } from '@paifu/game-protocol';

export function buildMatchSnapshot(
  rulesetId: string,
  revision: number,
  gamePhase: MatchGamePhase,
  seatBindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
  kyoku: KyokuState | null,
  viewerSeat: SeatIndex | null,
  ruleset: RiichiRulesetPolicy | null,
): MatchSnapshot {
  const seats: (Player | null)[] = [null, null, null, null];
  if (kyoku) {
    for (const player of kyoku.players) {
      seats[player.seat] = {
        seat: player.seat,
        playerId: player.playerId,
        displayName: player.displayName,
        score: player.score,
        riichi: player.riichi,
        melds: player.melds.map(toMeld),
        discards: player.discards.map((pondEntry) => ({
          tile: pondEntry.tile,
          tsumogiri: pondEntry.tsumogiri,
        })),
        concealedCount: player.concealed.length,
      };
    }
  } else {
    for (const binding of seatBindings) {
      if (!binding) continue;
      seats[binding.seat] = {
        seat: binding.seat,
        playerId: binding.playerId,
        displayName: binding.displayName,
        score: ruleset?.startingScore ?? 25000,
        riichi: false,
        melds: [],
        discards: [],
        concealedCount: 0,
      };
    }
  }

  let legalActions: GameAction[] = [];
  if (kyoku && ruleset && viewerSeat !== null && kyoku.phase !== KyokuTurnPhase.Ended) {
    legalActions = getLegalActions(kyoku, viewerSeat, ruleset);
  }

  const concealed =
    kyoku && viewerSeat !== null ? kyoku.players[viewerSeat].concealed.slice() : null;

  return {
    rulesetId,
    revision,
    gamePhase,
    exhaustiveDrawDeclarationMode:
      ruleset?.exhaustiveDrawDeclarationMode ?? ExhaustiveDrawDeclarationMode.Automatic,
    seats,
    kyoku: kyoku ? toKyoku(kyoku) : null,
    selfSeat: viewerSeat,
    concealed,
    legalActions,
  };
}
