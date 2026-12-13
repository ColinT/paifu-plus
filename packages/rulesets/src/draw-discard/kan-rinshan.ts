import { MeldKind } from '@paifu/game-protocol';
import { ORIGINAL_SEATS_COMPASS_ORDER, type KyokuState } from '@paifu/riichi-core';
import type { TileId } from '@paifu/tiles';

function isKanMeldKind(kind: MeldKind): boolean {
  return kind === MeldKind.Ankan || kind === MeldKind.Daiminkan || kind === MeldKind.Kakan;
}

/**
 * How many kan melds have already been called this kyoku, across every seat — the count of
 * rinshan draws already taken from the wall's back, needed to know which physical tile a new
 * one takes next (see {@link drawReplacementTileFromWallBack}).
 */
export function getKanMeldCountForKyoku(state: KyokuState): number {
  let count = 0;
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    for (const meld of state.players[originalSeat].melds) {
      if (isKanMeldKind(meld.kind)) {
        count += 1;
      }
    }
  }
  return count;
}

/**
 * Draws a kan's replacement tile from the back of the live wall (this ruleset has no separate
 * dead wall — see `draw-discard-wall.ts`). Tiles are physically stacked two-per-stack, drawn top
 * tile first; the back of the wall is consumed the same way, stack by stack from the tail, top
 * tile of each stack before its bottom tile. With `priorKanCount` replacement draws already
 * taken, an even count means the current tail stack is still whole (take its top tile, the
 * second-to-last array entry); an odd count means the top tile of that stack was already taken
 * (take the dangling bottom tile, now the last array entry).
 */
export function drawReplacementTileFromWallBack(
  wall: readonly TileId[],
  priorKanCount: number,
): { drawn: TileId; remaining: TileId[] } {
  if (wall.length === 0) {
    throw new Error('wall underflow for kan replacement draw');
  }
  const takeTopOfTailStack = priorKanCount % 2 === 0;
  const removalIndex = Math.max(0, wall.length - (takeTopOfTailStack ? 2 : 1));
  const drawn = wall[removalIndex]!;
  const remaining = [...wall.slice(0, removalIndex), ...wall.slice(removalIndex + 1)];
  return { drawn, remaining };
}
