import {
  ConcealedTileVisibility,
  GameActionKind,
  MatchSnapshotHandKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type MatchSnapshot,
  type Player,
  getIsAwaitingDiscardAfterCallForSeat,
  getLatestDiscardOrCallLocationForKyoku,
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
        tileId: slot.tileId,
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

export function buildTableViewModel(snapshot: MatchSnapshot): TableViewModel | null {
  if (snapshot.hand.kind !== MatchSnapshotHandKind.Shown) {
    return null;
  }
  const matchHand = snapshot.hand;
  const normalHandSize = getNormalHandSizeForRulesetId(snapshot.rulesetId);
  const openCallTilePlacementMode = getOpenCallTilePlacementModeForRulesetId(snapshot.rulesetId);
  const legalDiscardTileIds: TileId[] = [];
  for (const action of matchHand.legalActions) {
    if (action.kind === GameActionKind.Discard) {
      legalDiscardTileIds.push(action.tileId);
    }
  }

  const handTiles: TableHandTile[] = [];
  for (const slot of matchHand.concealed) {
    if (slot.kind !== ConcealedTileVisibility.Shown) {
      continue;
    }
    handTiles.push({
      tileId: slot.tileId,
      slotKind: HandTileSlotKind.Concealed,
    });
  }
  const kyoku = matchHand.kyoku;
  const selfSeatState =
    snapshot.seats[ORIGINAL_SEATS_COMPASS_ORDER.indexOf(matchHand.selfOriginalSeat)];
  const selfMelds = selfSeatState?.occupied === true ? selfSeatState.player.melds : [];
  const selfOpenMeldTileCount = selfMelds.reduce(
    (totalTileCount, meld) => totalTileCount + meld.tiles.length,
    0,
  );
  const selfCompleteHandSize = getCompleteHandSizeForRulesetId(snapshot.rulesetId, selfMelds);
  const isSelfAwaitingDiscardAfterCall = getIsAwaitingDiscardAfterCallForSeat(
    kyoku,
    matchHand.selfOriginalSeat,
  );
  const tsumoIndex = handTiles.length - 1;
  if (
    handTiles.length + selfOpenMeldTileCount >= selfCompleteHandSize &&
    tsumoIndex >= 0 &&
    !isSelfAwaitingDiscardAfterCall
  ) {
    const tsumoTile = handTiles[tsumoIndex];
    handTiles[tsumoIndex] = {
      ...tsumoTile,
      slotKind: HandTileSlotKind.Tsumo,
    };
  }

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
    brokenOriginalSeat: kyoku.wallBreak.brokenOriginalSeat,
    stackIndexFromPlayerRight: kyoku.wallBreak.stackIndexFromPlayerRight,
  };

  const seats = ORIGINAL_SEATS_COMPASS_ORDER.map((originalSeat, compassSeatIndex) => {
    const seatState = snapshot.seats[compassSeatIndex];
    const seatWind = getSeatWindForOriginalSeat(originalSeat, kyoku.dealerOriginalSeat);
    const seatWindLabel = getWindDisplayLabel(seatWind);
    const isDealer = originalSeat === kyoku.dealerOriginalSeat;
    const isSelfSeat = originalSeat === matchHand.selfOriginalSeat;
    const isAwaitingDiscardAfterCall = getIsAwaitingDiscardAfterCallForSeat(kyoku, originalSeat);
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
        openMelds: [],
        isAwaitingDiscardAfterCall,
      };
    }
    const discards = seatState.player.discards.map((pondEntry) => ({
      tileId: pondEntry.tileId,
      isTsumogiri: pondEntry.isTsumogiri,
    }));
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
      concealedHand: getTableSeatConcealedHandForPlayer(seatState.player, isSelfSeat),
      openMelds: mapPlayerOpenMeldsForTable(seatState.player, openCallTilePlacementMode),
      isAwaitingDiscardAfterCall,
    };
  });

  const opponentTedashiAnimationSeed = snapshot.opponentTedashiAnimationSeed;
  if (opponentTedashiAnimationSeed === undefined) {
    throw new Error('In-hand table view requires snapshot.opponentTedashiAnimationSeed.');
  }

  return {
    revision: snapshot.revision,
    phaseLabel: matchHand.kyoku.phase,
    opponentTedashiAnimationSeed,
    legalDiscardTileIds,
    selfOriginalSeat: matchHand.selfOriginalSeat,
    compassCenter,
    wallBreak,
    normalHandSize,
    rulesetId: snapshot.rulesetId,
    tileCatalog: snapshot.tileCatalog,
    handTiles,
    seats,
    latestDiscardOrCall: getLatestDiscardOrCallLocationForKyoku(kyoku),
    deadWallTiles: kyoku.deadWallTiles,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
    doraIndicatorPerimeterStackIndices: kyoku.doraIndicatorPerimeterStackIndices,
  };
}
