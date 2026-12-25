import { TileId } from '@paifu/tiles';
import {
  getNumberedSuitsInOrder,
  isCanonicalTileIdInNumberedSuit,
  NumberedSuit,
} from './numbered-suit.js';

export function getNumberedSuitForCanonicalTileId(canonicalTileId: TileId): NumberedSuit | null {
  for (const suit of getNumberedSuitsInOrder()) {
    if (isCanonicalTileIdInNumberedSuit(canonicalTileId, suit)) {
      return suit;
    }
  }
  return null;
}
