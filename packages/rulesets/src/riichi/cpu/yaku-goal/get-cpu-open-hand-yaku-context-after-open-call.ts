import { GameActionKind, MeldKind, MeldedTileOrigin } from '@paifu/game-protocol';
import {
  getOpenCallSeatRelation,
  OpenCallTilePlacementMode,
  sortHand,
  type KyokuState,
  type MatchRuleset,
  type OriginalSeat,
  type PlayerMeldedTile,
  type PlayerOpenMeld,
  type TileGameAction,
} from '@paifu/riichi-core';
import { getRankOrderedChiMeldTiles } from '../../chi-call-detection.js';
import {
  getCatalogOrderedMeldTiles,
  getOrderedMeldTiles,
  removeTilesFromConcealed,
} from '../../open-call-meld-tiles.js';
import {
  createCpuOpenHandYakuContext,
  type CpuOpenHandYakuContext,
} from './cpu-open-hand-yaku-context.js';

type OpenCallAction =
  | Extract<TileGameAction, { kind: GameActionKind.Pon }>
  | Extract<TileGameAction, { kind: GameActionKind.Chi }>
  | Extract<TileGameAction, { kind: GameActionKind.Daiminkan }>;

function getCalledTileSlotIndexForRotatedPlacement(
  winnerSeat: OriginalSeat,
  fromSeat: OriginalSeat,
  meldTileCount: number,
  ruleset: MatchRuleset,
): number {
  const seatRelation = getOpenCallSeatRelation(winnerSeat, fromSeat);
  return ruleset.getCalledTileSlotIndexForSeatRelation(seatRelation, meldTileCount);
}

function buildOpenMeldForCall(
  kyoku: KyokuState,
  winnerSeat: OriginalSeat,
  calledTile: PlayerMeldedTile,
  action: OpenCallAction,
  ruleset: MatchRuleset,
): PlayerOpenMeld {
  const policy = ruleset.openCallPolicy;
  if (policy === null) {
    throw new Error('open call policy required to simulate open call');
  }
  const tilePlacementMode = policy.tilePlacementMode;
  const fromSeat = calledTile.fromOriginalSeat;
  if (fromSeat === undefined) {
    throw new Error('called tile must include fromOriginalSeat');
  }

  if (action.kind === GameActionKind.Pon) {
    const orderedPonMeldTiles =
      tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
        ? getOrderedMeldTiles(
            calledTile,
            action.tileIds,
            getCalledTileSlotIndexForRotatedPlacement(winnerSeat, fromSeat, 3, ruleset),
          )
        : getCatalogOrderedMeldTiles(kyoku.tileCatalog, calledTile, action.tileIds);
    return { kind: MeldKind.Pon, tiles: orderedPonMeldTiles };
  }
  if (action.kind === GameActionKind.Chi) {
    const orderedChiMeldTiles =
      tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
        ? getOrderedMeldTiles(
            calledTile,
            action.tileIds,
            getCalledTileSlotIndexForRotatedPlacement(winnerSeat, fromSeat, 3, ruleset),
          )
        : getRankOrderedChiMeldTiles(calledTile, action.tileIds);
    return { kind: MeldKind.Chi, tiles: orderedChiMeldTiles };
  }
  const orderedDaiminkanMeldTiles =
    tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
      ? getOrderedMeldTiles(
          calledTile,
          action.tileIds,
          getCalledTileSlotIndexForRotatedPlacement(winnerSeat, fromSeat, 4, ruleset),
        )
      : getCatalogOrderedMeldTiles(kyoku.tileCatalog, calledTile, action.tileIds);
  return { kind: MeldKind.Daiminkan, tiles: orderedDaiminkanMeldTiles };
}

export function getCpuOpenHandYakuContextAfterOpenCall(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  action: OpenCallAction,
  ruleset: MatchRuleset,
): CpuOpenHandYakuContext {
  const lastDiscard = kyoku.lastDiscard;
  if (lastDiscard === null) {
    throw new Error('open call simulation requires lastDiscard');
  }
  const player = kyoku.players[originalSeat];
  const concealedTileIds = [...player.concealedTileIds];
  removeTilesFromConcealed(concealedTileIds, action.tileIds);
  const sortedConcealed = sortHand(kyoku.tileCatalog, concealedTileIds);

  const calledTile: PlayerMeldedTile = {
    origin: MeldedTileOrigin.FromDiscard,
    tileId: lastDiscard.tileId,
    isTsumogiri: false,
    fromOriginalSeat: lastDiscard.seat,
  };
  const meld = buildOpenMeldForCall(kyoku, originalSeat, calledTile, action, ruleset);
  const melds: readonly PlayerOpenMeld[] = [...player.melds, meld];

  return createCpuOpenHandYakuContext({
    originalSeat,
    concealedTileIds: sortedConcealed,
    melds,
    dealerOriginalSeat: kyoku.dealerOriginalSeat,
    round: kyoku.round,
    doraIndicatorTileIds: kyoku.doraIndicatorTileIds,
  });
}
