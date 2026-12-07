import {
  KyokuTurnPhase,
  MatchGamePhase,
  MatchSnapshotHandKind,
  type GameAction,
  type MatchSnapshot,
  type MatchSnapshotHand,
  type Player,
  type SnapshotSeatState,
} from '@paifu/game-protocol';
import { bindPlayerIds } from './bind-player-ids.js';
import { toMeld } from './meld.js';
import { toKyoku } from './to-kyoku.js';
import type { KyokuState } from './kyoku-state.js';
import type { SeatIndex } from './seat.js';
import type { MatchRecord } from './match-log/match-record.js';
import { ORIGINAL_SEATS_COMPASS_ORDER, type OriginalSeat } from './seats/original-seat.js';
import type { MatchRuleset } from './match-ruleset.js';
import { gameActionToWire } from './wire-game-action.js';
import { getTileCatalogWireLabels } from './tile-definition-label.js';
import type { TileCatalog } from './tile-catalog.js';
import { wireTiles } from './wire-tile.js';

export function originalSeatFromWireSeat(seat: SeatIndex): OriginalSeat {
  return ORIGINAL_SEATS_COMPASS_ORDER[seat]!;
}

function createEmptySnapshotSeats(): SnapshotSeatState[] {
  return [{ occupied: false }, { occupied: false }, { occupied: false }, { occupied: false }];
}

function setSnapshotSeatPlayer(seats: SnapshotSeatState[], player: Player): void {
  seats[player.seat] = { occupied: true, player };
}

function buildMatchSnapshotHand(
  kyoku: KyokuState | null,
  catalog: TileCatalog | null,
  viewerSeat: SeatIndex | null,
  legalActions: GameAction[],
): MatchSnapshotHand {
  if (!kyoku || viewerSeat === null) {
    return { kind: MatchSnapshotHandKind.Absent };
  }
  const concealed = catalog === null ? [] : wireTiles(catalog, kyoku.players[viewerSeat].concealed);
  return {
    kind: MatchSnapshotHandKind.Shown,
    kyoku: toKyoku(kyoku),
    selfSeat: viewerSeat,
    concealed,
    legalActions,
  };
}

/** Snapshot from log authority; legal actions come from {@link MatchRuleset.matchEngine}. */
export function buildMatchSnapshotFromRecord(
  rulesetId: string,
  revision: number,
  gamePhase: MatchGamePhase,
  seatBindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
  record: MatchRecord | null,
  viewerSeat: SeatIndex | null,
  ruleset: MatchRuleset,
): MatchSnapshot {
  const engine = ruleset.matchEngine;
  const catalog = record?.tileCatalog ?? ruleset.tileset.catalog;
  const tileCatalog = [...catalog.definitionIds];
  const tileLabels = getTileCatalogWireLabels(catalog);

  let kyoku: KyokuState | null = null;
  if (record && engine && record.kyokuLog.length > 0) {
    kyoku = bindPlayerIds(engine.project(record, ruleset), seatBindings);
  }

  const seats = createEmptySnapshotSeats();
  if (kyoku) {
    for (const player of kyoku.players) {
      setSnapshotSeatPlayer(seats, {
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
      });
    }
  } else {
    for (const binding of seatBindings) {
      if (!binding) continue;
      const original = originalSeatFromWireSeat(binding.seat);
      const score = record?.match.scores.get(original) ?? ruleset.startingScore;
      setSnapshotSeatPlayer(seats, {
        seat: binding.seat,
        playerId: binding.playerId,
        displayName: binding.displayName,
        score,
        riichi: false,
        melds: [],
        discards: [],
        concealedCount: 0,
      });
    }
  }

  let legalActions: GameAction[] = [];
  if (record && engine && kyoku && viewerSeat !== null && kyoku.phase !== KyokuTurnPhase.Ended) {
    const original = originalSeatFromWireSeat(viewerSeat);
    const tileActions = engine.legalTileActions(record, original, ruleset);
    legalActions = tileActions.map((action) => gameActionToWire(catalog, action));
  }

  const hand = buildMatchSnapshotHand(kyoku, catalog, viewerSeat, legalActions);

  return {
    rulesetId,
    revision,
    gamePhase,
    tileCatalog,
    tileLabels,
    exhaustiveDrawDeclarationMode: ruleset.exhaustiveDrawDeclarationMode,
    seats,
    hand,
  };
}
