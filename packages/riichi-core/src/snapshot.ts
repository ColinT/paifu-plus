import { HandEndKind, KyokuTurnPhase, MatchGamePhase, MeldKind } from '@paifu/game-protocol';
import type { KyokuState } from './kyoku-state.js';
import type { SeatIndex } from './seat.js';
import type { LegalAction } from './actions.js';
import { getLegalActions } from './engine/riichi-engine.js';
import type { RiichiRulesetPolicy } from './ruleset-policy.js';

export interface PlayerPublicSnapshot {
  readonly seat: number;
  readonly playerId: string;
  readonly displayName: string;
  readonly score: number;
  readonly riichi: boolean;
  readonly melds: readonly {
    readonly kind: MeldKind;
    readonly tiles: readonly number[];
    readonly fromSeat?: number;
  }[];
  readonly discards: readonly { readonly tile: number; readonly tsumogiri: boolean }[];
  readonly concealedCount: number;
}

export interface KyokuPublicSnapshot {
  readonly round: number;
  readonly honba: number;
  readonly riichiSticks: number;
  readonly dealerSeat: number;
  readonly doraIndicators: readonly number[];
  readonly phase: KyokuTurnPhase;
  readonly turnSeat: number | null;
  readonly wallRemaining: number;
  readonly lastDiscard: { readonly tile: number; readonly seat: number } | null;
  readonly handEnd: HandEndPublicSnapshot | null;
}

export interface HandEndPublicSnapshot {
  readonly kind: HandEndKind;
  readonly winner?: number;
  readonly loser?: number;
  readonly winningTile?: number;
  readonly han?: number;
  readonly fu?: number;
  readonly scoreText?: string;
  readonly yaku?: readonly { readonly name: string; readonly han: number }[];
}

export interface MatchSnapshot {
  readonly rulesetId: string;
  readonly revision: number;
  readonly gamePhase: MatchGamePhase;
  readonly seats: readonly (PlayerPublicSnapshot | null)[];
  readonly kyoku: KyokuPublicSnapshot | null;
  readonly selfSeat: number | null;
  readonly concealed: readonly number[] | null;
  readonly legalActions: readonly LegalAction[];
}

export function buildMatchSnapshot(
  rulesetId: string,
  revision: number,
  gamePhase: MatchSnapshot['gamePhase'],
  seatBindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
  kyoku: KyokuState | null,
  viewerSeat: SeatIndex | null,
  ruleset: RiichiRulesetPolicy | null,
): MatchSnapshot {
  const seats: (PlayerPublicSnapshot | null)[] = [null, null, null, null];
  if (kyoku) {
    for (const player of kyoku.players) {
      seats[player.seat] = {
        seat: player.seat,
        playerId: player.playerId,
        displayName: player.displayName,
        score: player.score,
        riichi: player.riichi,
        melds: player.melds.map((meld) => ({
          kind: meld.kind,
          tiles: [...meld.tiles],
          fromSeat: meld.fromSeat,
        })),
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

  let legalActions: LegalAction[] = [];
  if (kyoku && ruleset && viewerSeat !== null && kyoku.phase !== KyokuTurnPhase.Ended) {
    if (kyoku.phase === KyokuTurnPhase.Draw) {
      const advanced = { ...kyoku };
      // Caller should advance draw before snapshot; still expose empty legal until discard.
    }
    legalActions = getLegalActions(kyoku, viewerSeat, ruleset);
  }

  const concealed =
    kyoku && viewerSeat !== null ? kyoku.players[viewerSeat].concealed.slice() : null;

  return {
    rulesetId,
    revision,
    gamePhase,
    seats,
    kyoku: kyoku
      ? {
          round: kyoku.round,
          honba: kyoku.honba,
          riichiSticks: kyoku.riichiSticks,
          dealerSeat: kyoku.dealerSeat,
          doraIndicators: kyoku.doraIndicators,
          phase: kyoku.phase,
          turnSeat: kyoku.turnSeat,
          wallRemaining: kyoku.wall.length,
          lastDiscard: kyoku.lastDiscard,
          handEnd: kyoku.handEnd
            ? {
                kind: kyoku.handEnd.kind,
                winner: kyoku.handEnd.winner,
                loser: kyoku.handEnd.loser,
                winningTile: kyoku.handEnd.winningTile,
                han: kyoku.handEnd.han,
                fu: kyoku.handEnd.fu,
                scoreText: kyoku.handEnd.scoreText,
                yaku: kyoku.handEnd.yaku,
              }
            : null,
        }
      : null,
    selfSeat: viewerSeat,
    concealed,
    legalActions,
  };
}
