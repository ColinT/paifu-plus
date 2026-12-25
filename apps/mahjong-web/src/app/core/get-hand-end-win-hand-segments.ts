import type { HandEndWinReveal } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { OpenCallTilePlacementMode } from '@paifu/rulesets';
import { getShownTileIdForHandEndMeldedTile } from './get-shown-tile-id-for-hand-end-melded-tile.js';
import { HandEndWinHandSegmentKind } from './hand-end-win-hand-segment-kind.js';
import { mapWireMeldsToTableOpenMelds } from './map-player-open-melds-for-table.js';
import { getMeldPreviewSlotsForTableOpenMeld, type MeldPreviewSlot } from './meld-preview-slot.js';

export type HandEndWinHandSegment =
  | {
      readonly kind: HandEndWinHandSegmentKind.Concealed;
      readonly tileIds: readonly TileId[];
    }
  | {
      readonly kind: HandEndWinHandSegmentKind.OpenMeld;
      readonly previewSlots: readonly MeldPreviewSlot[];
    }
  | {
      readonly kind: HandEndWinHandSegmentKind.WinningTile;
      readonly tileId: TileId;
    };

function isWinningTileShownInRevealMelds(reveal: HandEndWinReveal): boolean {
  for (const meld of reveal.melds) {
    for (const meldedTile of meld.tiles) {
      const tileId = getShownTileIdForHandEndMeldedTile(meldedTile);
      if (tileId === reveal.winningTileId) {
        return true;
      }
    }
  }
  return false;
}

function getConcealedTileIdsForWinHandRow(reveal: HandEndWinReveal): readonly TileId[] {
  if (isWinningTileShownInRevealMelds(reveal)) {
    return [...reveal.concealedTileIds];
  }
  if (!reveal.isWinningTileFromDraw) {
    return [...reveal.concealedTileIds];
  }
  const concealed = [...reveal.concealedTileIds];
  const winIndex = concealed.indexOf(reveal.winningTileId);
  if (winIndex >= 0) {
    concealed.splice(winIndex, 1);
  }
  return concealed;
}

function isWinningTileShownInSeparateSegment(reveal: HandEndWinReveal): boolean {
  return !isWinningTileShownInRevealMelds(reveal);
}

/**
 * Left-to-right: concealed hand, open melds (table layout, claim order read right-to-left),
 * winning tile.
 */
export function getHandEndWinHandSegments(
  reveal: HandEndWinReveal,
  openCallTilePlacementMode: OpenCallTilePlacementMode,
): readonly HandEndWinHandSegment[] {
  const segments: HandEndWinHandSegment[] = [];

  const concealedTileIds = getConcealedTileIdsForWinHandRow(reveal);
  if (concealedTileIds.length > 0) {
    segments.push({
      kind: HandEndWinHandSegmentKind.Concealed,
      tileIds: concealedTileIds,
    });
  }

  const tableMelds = mapWireMeldsToTableOpenMelds(reveal.melds, openCallTilePlacementMode);
  for (let meldIndex = tableMelds.length - 1; meldIndex >= 0; meldIndex -= 1) {
    const tableMeld = tableMelds[meldIndex]!;
    segments.push({
      kind: HandEndWinHandSegmentKind.OpenMeld,
      previewSlots: getMeldPreviewSlotsForTableOpenMeld(tableMeld),
    });
  }

  if (isWinningTileShownInSeparateSegment(reveal)) {
    segments.push({
      kind: HandEndWinHandSegmentKind.WinningTile,
      tileId: reveal.winningTileId,
    });
  }

  return segments;
}
