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
import type { RiichiRuleset } from './riichi-ruleset.js';
import { wireTiles } from './wire-tile.js';

export type { MatchSnapshot } from '@paifu/game-protocol';

export function buildMatchSnapshot(
  rulesetId: string,
  revision: number,
  gamePhase: MatchGamePhase,
  seatBindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
  kyoku: KyokuState | null,
  viewerSeat: SeatIndex | null,
  ruleset: RiichiRuleset | null,
): MatchSnapshot {
  const catalog = kyoku?.tileCatalog ?? ruleset?.tileset.catalog ?? null;
  const tileCatalog = catalog ? [...catalog.definitionIds] : [];

  const seats: (Player | null)[] = [null, null, null, null];
  if (kyoku && catalog) {
    for (const player of kyoku.players) {
      seats[player.seat] = {
        seat: player.seat,
        playerId: player.playerId,
        displayName: player.displayName,
        score: player.score,
        riichi: player.riichi,
        melds: player.melds.map((meld) => toMeld(catalog, meld)),
        discards: player.discards.map((pondEntry) => ({
          tile: wireTiles(catalog, [pondEntry.tile])[0]!,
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
    kyoku && catalog && viewerSeat !== null
      ? wireTiles(catalog, kyoku.players[viewerSeat].concealed)
      : null;

  return {
    rulesetId,
    revision,
    gamePhase,
    tileCatalog,
    exhaustiveDrawDeclarationMode:
      ruleset?.exhaustiveDrawDeclarationMode ?? ExhaustiveDrawDeclarationMode.Automatic,
    seats,
    kyoku: kyoku ? toKyoku(kyoku) : null,
    selfSeat: viewerSeat,
    concealed,
    legalActions,
  };
}
