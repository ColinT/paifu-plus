import {
  ConcealedTileVisibility,
  GameActionKind,
  MatchSnapshotHandKind,
  MeldKind,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type MatchSnapshot,
  type Meld,
  type Player,
  getRoundHandDisplayNumber,
  getRoundWindForRoundIndex,
  getSeatWindForOriginalSeat,
  getTileDisplayLabel,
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
  getNormalHandSizeForRulesetId,
  getOpenCallTilePlacementModeForRulesetId,
} from '@paifu/rulesets';
import { mapPlayerOpenMeldsForTable } from './map-player-open-melds-for-table.js';

function isKanMeld(meld: Meld): boolean {
  return (
    meld.kind === MeldKind.Ankan || meld.kind === MeldKind.Daiminkan || meld.kind === MeldKind.Kakan
  );
}

/**
 * A kan meld holds 4 tiles instead of 3, growing a player's complete hand by one tile beyond
 * {@link getNormalHandSizeForRulesetId} per kan called — the ruleset's normal-hand-size baseline
 * is not a cap after kan.
 */
function getCompleteHandSizeForPlayerMelds(normalHandSize: number, melds: readonly Meld[]): number {
  const kanCount = melds.filter(isKanMeld).length;
  return normalHandSize + kanCount;
}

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
        displayLabel: getTileDisplayLabel(slot.tile),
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
      displayLabel: getTileDisplayLabel(slot.tile),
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
  const selfCompleteHandSize = getCompleteHandSizeForPlayerMelds(normalHandSize, selfMelds);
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
        discards: [],
        concealedHand: [],
        openMelds: [],
      };
    }
    const discards = seatState.player.discards.map((pondEntry) => ({
      tileId: pondEntry.tile,
      displayLabel: getTileDisplayLabel(pondEntry.tile),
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
      discards,
      concealedHand: getTableSeatConcealedHandForPlayer(seatState.player, isSelfSeat),
      openMelds: mapPlayerOpenMeldsForTable(seatState.player, openCallTilePlacementMode),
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
