import {
  GameActionKind,
  MeldedTileOrigin,
  type GameActionCandidateTile,
  type GameActionMeldTile,
} from '@paifu/game-protocol';
import type { MeldFormingTileGameAction, PlayerOpenMeld, TileCatalog } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';
import { getPonMeldForKakanTile } from './kan-call-detection.js';

type TaggedTile = {
  readonly tileId: TileId;
  readonly isCalledTile: boolean;
};

/** Tag before sort: sorting by value first would lose track of which copy was the called one. */
function getSortedTaggedTiles(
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
): readonly GameActionMeldTile[] {
  switch (action.kind) {
    case GameActionKind.Pon:
    case GameActionKind.Chi: {
      const calledTile = getCalledCandidateTile(candidateTiles);
      const taggedTiles: TaggedTile[] = [
        { tileId: action.tileIds[0], isCalledTile: false },
        { tileId: action.tileIds[1], isCalledTile: false },
        { tileId: calledTile.tileId, isCalledTile: true },
      ];
      return toAlwaysShownMeldTiles(getSortedTaggedTiles(taggedTiles, catalog));
    }
    case GameActionKind.Daiminkan: {
      const calledTile = getCalledCandidateTile(candidateTiles);
      const taggedTiles: TaggedTile[] = [
        ...action.tileIds.map((tileId): TaggedTile => ({ tileId, isCalledTile: false })),
        { tileId: calledTile.tileId, isCalledTile: true },
      ];
      return toAlwaysShownMeldTiles(getSortedTaggedTiles(taggedTiles, catalog));
    }
    case GameActionKind.Ankan: {
      const taggedTiles: TaggedTile[] = action.tileIds.map((tileId) => ({
        tileId,
        isCalledTile: false,
      }));
      const sortedTiles = getSortedTaggedTiles(taggedTiles, catalog);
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
