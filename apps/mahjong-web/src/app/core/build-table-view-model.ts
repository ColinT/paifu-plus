import {
  ConcealedTileVisibility,
  GameActionKind,
  MatchSnapshotHandKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type MatchSnapshot,
  type Player,
  getRoundHandDisplayNumber,
  getRoundWindForRoundIndex,
  getSeatWindForOriginalSeat,
  getWindDisplayLabel,
  type TileId,
} from '@paifu/game-protocol';
import {
  HandTileSlotKind,
  type TableHandTile,
  type TableSeatConcealedSlot,
  type TableViewModel,
} from '@paifu/playcanvas-table';
import {
  getCompleteHandSizeForRulesetId,
  getNormalHandSizeForRulesetId,
  getOpenCallTilePlacementModeForRulesetId,
} from '@paifu/rulesets';
import { mapPlayerOpenMeldsForTable } from './map-player-open-melds-for-table.js';

function getTableSeatConcealedHandForPlayer(
  player: Player,
  isSelfSeat: boolean,
): TableSeatConcealedSlot[] {
  if (isSelfSeat) {
    return [];
  }
  if (player.concealedTiles !== undefined) {
    return player.concealedTiles.map((slot) => {
      if (slot.kind === ConcealedTileVisibility.Hidden) {
        return { kind: ConcealedTileVisibility.Hidden };
      }
      return {
        kind: ConcealedTileVisibility.Shown,
        tileId: slot.tile,
      };
    });
  }
  if (player.concealedCount <= 0) {
    return [];
  }
  return Array.from({ length: player.concealedCount }, () => ({
    kind: ConcealedTileVisibility.Hidden,
  }));
}

/**
 * Concealed tile count to lay this seat's open melds out against — self's `concealedHand` is
 * always empty (self renders a 2D hand screen instead), so self uses its real hand tile count;
 * opponents use their concealed row length, or a tiles-remaining estimate once that's empty too.
 */
function getConcealedSlotCountForOpenMeldLayout(
  isSelfSeat: boolean,
  selfHandTileCount: number,
  concealedHandLength: number,
  openMeldCount: number,
  normalHandSize: number,
): number {
  if (isSelfSeat) {
    return Math.max(selfHandTileCount, 1);
  }
  if (concealedHandLength > 0) {
    return concealedHandLength;
  }
  const meldTileCount = openMeldCount * 3;
  return Math.max(normalHandSize - meldTileCount, 1);
}

export function buildTableViewModel(snapshot: MatchSnapshot): TableViewModel | null {
  if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
    return null;
  }
  const matchHand = snapshot.hand;
  const normalHandSize = getNormalHandSizeForRulesetId(snapshot.rulesetId);
  const openCallTilePlacementMode = getOpenCallTilePlacementModeForRulesetId(snapshot.rulesetId);
  const legalDiscardTiles = new Set<TileId>();
  for (const action of matchHand.legalActions) {
    if (action.kind === GameActionKind.Discard) {
      legalDiscardTiles.add(action.tile);
    }
  }

  const handTiles: TableHandTile[] = [];
  for (const slot of matchHand.concealed) {
    if (slot.kind !== ConcealedTileVisibility.Shown) {
      continue;
    }
    handTiles.push({
      tileId: slot.tile,
      isDiscardable: legalDiscardTiles.has(slot.tile),
      slotKind: HandTileSlotKind.Concealed,
    });
  }
  const selfSeatState =
    snapshot.seats[ORIGINAL_SEATS_COMPASS_ORDER.indexOf(matchHand.selfOriginalSeat)];
  const selfMelds = selfSeatState?.occupied === true ? selfSeatState.player.melds : [];
  const selfOpenMeldTileCount = selfMelds.reduce(
    (totalTileCount, meld) => totalTileCount + meld.tiles.length,
    0,
  );
  const selfCompleteHandSize = getCompleteHandSizeForRulesetId(snapshot.rulesetId, selfMelds);
  const tsumoIndex = handTiles.length - 1;
  if (handTiles.length + selfOpenMeldTileCount >= selfCompleteHandSize && tsumoIndex >= 0) {
    const tsumoTile = handTiles[tsumoIndex];
    handTiles[tsumoIndex] = {
      ...tsumoTile,
      slotKind: HandTileSlotKind.Tsumo,
    };
  }

  const kyoku = matchHand.kyoku;
  const roundWind = getRoundWindForRoundIndex(kyoku.round);
  const roundWindLabel = getWindDisplayLabel(roundWind);
  const handInRound = getRoundHandDisplayNumber(kyoku.round, kyoku.dealerOriginalSeat);
  const compassCenter = {
    roundTitle: `${roundWindLabel} ${handInRound}`,
    riichiSticks: kyoku.riichiSticks,
    wallRemaining: kyoku.wallRemaining,
    diceRoll: { values: kyoku.diceRoll.values, total: kyoku.diceRoll.total },
  };
  const wallBreak = {
    brokenCompassSeatIndex: ORIGINAL_SEATS_COMPASS_ORDER.indexOf(
      kyoku.wallBreak.brokenOriginalSeat,
    ),
    stackIndexFromPlayerRight: kyoku.wallBreak.stackIndexFromPlayerRight,
  };

  const seats = ORIGINAL_SEATS_COMPASS_ORDER.map((originalSeat, compassSeatIndex) => {
    const seatState = snapshot.seats[compassSeatIndex];
    const seatWind = getSeatWindForOriginalSeat(originalSeat, kyoku.dealerOriginalSeat);
    const seatWindLabel = getWindDisplayLabel(seatWind);
    const isDealer = originalSeat === kyoku.dealerOriginalSeat;
    const isSelfSeat = originalSeat === matchHand.selfOriginalSeat;
    if (!seatState?.occupied) {
      return {
        originalSeat,
        displayName: '',
        score: 0,
        seatWind,
        seatWindLabel,
        isDealer,
        isRiichi: false,
        isOccupied: false,
        isSelfSeat,
        discards: [],
        concealedHand: [],
        concealedSlotCountForOpenMeldLayout: 0,
        openMelds: [],
      };
    }
    const discards = seatState.player.discards.map((pondEntry) => ({
      tileId: pondEntry.tile,
      isTsumogiri: pondEntry.isTsumogiri,
    }));
    const concealedHand = getTableSeatConcealedHandForPlayer(seatState.player, isSelfSeat);
    const openMelds = mapPlayerOpenMeldsForTable(seatState.player, openCallTilePlacementMode);
    const concealedSlotCountForOpenMeldLayout = getConcealedSlotCountForOpenMeldLayout(
      isSelfSeat,
      handTiles.length,
      concealedHand.length,
      openMelds.length,
      normalHandSize,
    );
    return {
      originalSeat,
      displayName: seatState.player.displayName,
      score: seatState.player.score,
      seatWind,
      seatWindLabel,
      isDealer,
      isRiichi: seatState.player.isRiichi,
      isOccupied: true,
      isSelfSeat,
      discards,
      concealedHand,
      concealedSlotCountForOpenMeldLayout,
      openMelds,
    };
  });

  return {
    revision: snapshot.revision,
    phaseLabel: matchHand.kyoku.phase,
    selfOriginalSeat: matchHand.selfOriginalSeat,
    compassCenter,
    wallBreak,
    normalHandSize,
    rulesetId: snapshot.rulesetId,
    tileCatalog: snapshot.tileCatalog,
    handTiles,
    seats,
  };
}
