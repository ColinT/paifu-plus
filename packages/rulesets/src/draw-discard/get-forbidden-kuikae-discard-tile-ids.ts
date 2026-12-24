import {
  KyokuTurnPhase,
  LatestDiscardOrCallLocationKind,
  MeldKind,
  MeldedTileOrigin,
  type TileId,
} from '@paifu/game-protocol';
import { type KyokuState, type OriginalSeat } from '@paifu/riichi-core';
import { getChiCallPairsFromConcealed } from './chi-call-detection.js';

function getPairKey(leftTileId: TileId, rightTileId: TileId): string {
  if (leftTileId < rightTileId) {
    return `${leftTileId}\0${rightTileId}`;
  }
  return `${rightTileId}\0${leftTileId}`;
}

function getChosenChiHandPairKeyFromMeld(fromHandTileIds: readonly TileId[]): string | null {
  if (fromHandTileIds.length !== 2) {
    return null;
  }
  return getPairKey(fromHandTileIds[0]!, fromHandTileIds[1]!);
}

/** Tile ids that cannot be discarded on the turn immediately after an open chi (kuikae). */
export function getForbiddenKuikaeDiscardTileIds(
  state: KyokuState,
  originalSeat: OriginalSeat,
): ReadonlySet<TileId> {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== originalSeat) {
    return new Set();
  }
  const latestDiscardOrCall = state.latestDiscardOrCall;
  if (
    latestDiscardOrCall === null ||
    latestDiscardOrCall.kind !== LatestDiscardOrCallLocationKind.Meld ||
    latestDiscardOrCall.seat !== originalSeat ||
    latestDiscardOrCall.isKan
  ) {
    return new Set();
  }

  const player = state.players[originalSeat];
  const newestMeld = player.melds.at(-1);
  if (newestMeld === undefined || newestMeld.kind !== MeldKind.Chi) {
    return new Set();
  }

  const calledTileId = newestMeld.tiles.find(
    (tile) => tile.origin === MeldedTileOrigin.FromDiscard,
  )?.tileId;
  if (calledTileId === undefined) {
    return new Set();
  }

  const fromHandTileIds = newestMeld.tiles
    .filter((tile) => tile.origin === MeldedTileOrigin.FromHand)
    .map((tile) => tile.tileId);
  const chosenPairKey = getChosenChiHandPairKeyFromMeld(fromHandTileIds);
  if (chosenPairKey === null) {
    return new Set();
  }

  const concealedBeforeChi = [...player.concealedTileIds, ...fromHandTileIds];
  const alternatePairs = getChiCallPairsFromConcealed(concealedBeforeChi, calledTileId);
  const forbidden = new Set<TileId>();
  for (const pair of alternatePairs) {
    if (getPairKey(pair[0], pair[1]) === chosenPairKey) {
      continue;
    }
    forbidden.add(pair[0]);
    forbidden.add(pair[1]);
  }
  return forbidden;
}
