import {
  GameActionKind,
  MeldedTileOrigin,
  type GameActionCandidateTile,
  type GameActionMeldTile,
} from '@paifu/game-protocol';
import {
  getOpenCallSeatRelation,
  OpenCallTilePlacementMode,
  type MatchRuleset,
  type MeldFormingTileGameAction,
  type OpenCallMeldPreviewContext,
  OpenCallMeldPreviewContextKind,
  type PlayerMeldedTile,
  type PlayerOpenMeld,
  type TileCatalog,
} from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getRankOrderedChiMeldTiles } from './chi-call-detection.js';
import { getPonMeldForKakanTile } from './kan-call-detection.js';

type TaggedTile = {
  readonly tileId: TileId;
  readonly isCalledTile: boolean;
};

export type DrawDiscardOpenCallMeldPreviewParams = {
  readonly tilePlacementMode: OpenCallTilePlacementMode;
  readonly meldPreviewContext: OpenCallMeldPreviewContext;
  readonly getCalledTileSlotIndexForSeatRelation: MatchRuleset['getCalledTileSlotIndexForSeatRelation'];
};

/** Catalog order for pon/daiminkan when seat-relation placement does not apply. */
function getCatalogSortedTaggedTiles(
  taggedTiles: readonly TaggedTile[],
  catalog: TileCatalog,
): TaggedTile[] {
  return taggedTiles.slice().sort((left, right) => catalog.compare(left.tileId, right.tileId));
}

function toAlwaysShownMeldTiles(taggedTiles: readonly TaggedTile[]): readonly GameActionMeldTile[] {
  return taggedTiles.map((tile) => ({
    ...tile,
    isAddedTile: false,
    isConcealedFromOtherPlayers: false,
  }));
}

function getCalledCandidateTile(
  candidateTiles: readonly GameActionCandidateTile[],
): GameActionCandidateTile {
  const calledTile = candidateTiles.find((tile) => tile.isCalledTile);
  if (calledTile === undefined) {
    throw new Error('expected a called tile among candidateTiles');
  }
  return calledTile;
}

function getTaggedTilesInCalledSlotOrder(
  handTileIds: readonly TileId[],
  calledTileId: TileId,
  calledTileSlotIndex: number,
): readonly TaggedTile[] {
  const ordered: TaggedTile[] = [];
  let handTileIndex = 0;
  const slotCount = handTileIds.length + 1;
  for (let slotIndex = 0; slotIndex < slotCount; slotIndex += 1) {
    if (slotIndex === calledTileSlotIndex) {
      ordered.push({ tileId: calledTileId, isCalledTile: true });
    } else {
      ordered.push({ tileId: handTileIds[handTileIndex]!, isCalledTile: false });
      handTileIndex += 1;
    }
  }
  return ordered;
}

function getCalledTileSlotIndexForMeldPreview(
  meldPreviewContext: OpenCallMeldPreviewContext,
  meldTileCount: number,
  getCalledTileSlotIndexForSeatRelation: MatchRuleset['getCalledTileSlotIndexForSeatRelation'],
): number | null {
  if (meldPreviewContext.kind !== OpenCallMeldPreviewContextKind.ClaimWindow) {
    return null;
  }
  const seatRelation = getOpenCallSeatRelation(
    meldPreviewContext.callerOriginalSeat,
    meldPreviewContext.discarderOriginalSeat,
  );
  return getCalledTileSlotIndexForSeatRelation(seatRelation, meldTileCount);
}

function playerMeldedTilesToGameActionMeldTiles(
  meldedTiles: readonly PlayerMeldedTile[],
): readonly GameActionMeldTile[] {
  return meldedTiles.map((meldedTile) => ({
    tileId: meldedTile.tileId,
    isCalledTile: meldedTile.origin === MeldedTileOrigin.FromDiscard,
    isAddedTile: false,
    isConcealedFromOtherPlayers: false,
  }));
}

function getOpenCallTaggedTiles(
  catalog: TileCatalog,
  handTileIds: readonly TileId[],
  calledTileId: TileId,
  openCallPreview: DrawDiscardOpenCallMeldPreviewParams,
): readonly TaggedTile[] {
  const calledTileSlotIndex =
    openCallPreview.tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
      ? getCalledTileSlotIndexForMeldPreview(
          openCallPreview.meldPreviewContext,
          handTileIds.length + 1,
          openCallPreview.getCalledTileSlotIndexForSeatRelation,
        )
      : null;
  if (calledTileSlotIndex !== null) {
    return getTaggedTilesInCalledSlotOrder(handTileIds, calledTileId, calledTileSlotIndex);
  }
  const taggedTiles: TaggedTile[] = [
    ...handTileIds.map((tileId): TaggedTile => ({ tileId, isCalledTile: false })),
    { tileId: calledTileId, isCalledTile: true },
  ];
  return getCatalogSortedTaggedTiles(taggedTiles, catalog);
}

/**
 * Standard riichi concealment: pon, chi, and daiminkan are always fully shown once called; ankan
 * shows 2 of its 4 tiles face-down (the other two face-up), since it is declared from a fully
 * concealed hand rather than claimed; kakan's single added tile is shown. A ruleset with
 * different rules (e.g. some Chinese variants show 0 of 4 ankan tiles) implements its own
 * version of this function instead — see {@link MatchRuleset.getGameActionMeldTiles}.
 */
export function getDrawDiscardGameActionMeldTiles(
  catalog: TileCatalog,
  action: MeldFormingTileGameAction,
  candidateTiles: readonly GameActionCandidateTile[],
  existingMelds: readonly PlayerOpenMeld[],
  openCallPreview: DrawDiscardOpenCallMeldPreviewParams,
): readonly GameActionMeldTile[] {
  switch (action.kind) {
    case GameActionKind.Pon: {
      const calledTile = getCalledCandidateTile(candidateTiles);
      const taggedTiles = getOpenCallTaggedTiles(
        catalog,
        action.tileIds,
        calledTile.tileId,
        openCallPreview,
      );
      return toAlwaysShownMeldTiles(taggedTiles);
    }
    case GameActionKind.Chi: {
      const calledTile = getCalledCandidateTile(candidateTiles);
      if (openCallPreview.tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated) {
        const calledTileSlotIndex = getCalledTileSlotIndexForMeldPreview(
          openCallPreview.meldPreviewContext,
          3,
          openCallPreview.getCalledTileSlotIndexForSeatRelation,
        );
        if (calledTileSlotIndex !== null) {
          return toAlwaysShownMeldTiles(
            getTaggedTilesInCalledSlotOrder(action.tileIds, calledTile.tileId, calledTileSlotIndex),
          );
        }
      }
      if (openCallPreview.meldPreviewContext.kind !== OpenCallMeldPreviewContextKind.ClaimWindow) {
        throw new Error('chi meld preview requires claim-window context');
      }
      const rankOrdered = getRankOrderedChiMeldTiles(
        {
          origin: MeldedTileOrigin.FromDiscard,
          tileId: calledTile.tileId,
          isTsumogiri: false,
          fromOriginalSeat: openCallPreview.meldPreviewContext.discarderOriginalSeat,
        },
        action.tileIds,
      );
      return playerMeldedTilesToGameActionMeldTiles(rankOrdered);
    }
    case GameActionKind.Daiminkan: {
      const calledTile = getCalledCandidateTile(candidateTiles);
      const taggedTiles = getOpenCallTaggedTiles(
        catalog,
        action.tileIds,
        calledTile.tileId,
        openCallPreview,
      );
      return toAlwaysShownMeldTiles(taggedTiles);
    }
    case GameActionKind.Ankan: {
      const taggedTiles: TaggedTile[] = action.tileIds.map((tileId) => ({
        tileId,
        isCalledTile: false,
      }));
      const sortedTiles = getCatalogSortedTaggedTiles(taggedTiles, catalog);
      return sortedTiles.map((tile, index) => ({
        ...tile,
        isAddedTile: false,
        isConcealedFromOtherPlayers: index === 0 || index === sortedTiles.length - 1,
      }));
    }
    case GameActionKind.Kakan: {
      const ponMeld = getPonMeldForKakanTile(existingMelds, action.tileId);
      if (ponMeld === undefined) {
        throw new Error('kakan has no matching pon meld');
      }
      const ponMeldTiles: readonly GameActionMeldTile[] = ponMeld.tiles.map((meldedTile) => ({
        tileId: meldedTile.tileId,
        isCalledTile: meldedTile.origin === MeldedTileOrigin.FromDiscard,
        isAddedTile: false,
        isConcealedFromOtherPlayers: false,
      }));
      const addedTile: GameActionMeldTile = {
        tileId: action.tileId,
        isCalledTile: false,
        isAddedTile: true,
        isConcealedFromOtherPlayers: false,
      };
      return [...ponMeldTiles, addedTile];
    }
  }
}
