import { type DiceRoll, type MatchTileset, OriginalSeat, type WallBreak } from '@paifu/riichi-core';
import { TileId } from '@paifu/tiles';
import { getFirstLiveStackPerimeterIndex, WALL_TILES_PER_STACK } from './wall-break.js';

/** Match / deal seed that builds a deterministic East ankan smoke hand and wall break. */
export const SMOKE_EAST_ANKAN_MATCH_SEED = 'smoke-east-ankan';

export function isSmokeEastAnkanMatchSeed(seed: string): boolean {
  return seed === SMOKE_EAST_ANKAN_MATCH_SEED || seed.endsWith(`:${SMOKE_EAST_ANKAN_MATCH_SEED}`);
}

/**
 * Dice total 9 with two dice → wall break on East, stack 8 from player right (perimeter stack 8).
 * Live draws start at perimeter stack 9 (canonical tile index 18).
 */
export const SMOKE_EAST_ANKAN_DICE_ROLL: DiceRoll = { values: [3, 6], total: 9 };

export const SMOKE_EAST_ANKAN_WALL_BREAK: WallBreak = {
  brokenOriginalSeat: OriginalSeat.East,
  stackIndexFromPlayerRight: 8,
};

const SMOKE_EAST_EAST_HAND_TILES: readonly TileId[] = [
  TileId.Man1,
  TileId.Man1,
  TileId.Man1,
  TileId.Man1,
  TileId.Man2,
  TileId.Man3,
  TileId.Man4,
  TileId.Man5,
  TileId.Man6,
  TileId.Man7,
  TileId.Man8,
  TileId.Man9,
  TileId.Pin1,
  TileId.Pin2,
];

export type SmokeEastAnkanWallBuildOverrides = {
  readonly diceRoll: DiceRoll;
  readonly wallBreak: WallBreak;
  readonly shuffledTileIds: readonly TileId[];
};

export function getSmokeEastAnkanWallBuildOverrides(
  tileset: MatchTileset,
  stacksPerSide: number,
): SmokeEastAnkanWallBuildOverrides {
  const counts = new Map<TileId, number>();
  for (const tileId of tileset.wallTileIds) {
    counts.set(tileId, (counts.get(tileId) ?? 0) + 1);
  }

  function takeFromWallMultiset(tileId: TileId): void {
    const remaining = counts.get(tileId) ?? 0;
    if (remaining <= 0) {
      throw new Error(`smoke east ankan deal: wall multiset missing ${tileId}`);
    }
    counts.set(tileId, remaining - 1);
  }

  for (const tileId of SMOKE_EAST_EAST_HAND_TILES) {
    takeFromWallMultiset(tileId);
  }

  const liveStartTileIndex =
    getFirstLiveStackPerimeterIndex(SMOKE_EAST_ANKAN_WALL_BREAK, stacksPerSide) *
    WALL_TILES_PER_STACK;
  const canonical = new Array<TileId>(tileset.wallTileIds.length);
  for (let handIndex = 0; handIndex < SMOKE_EAST_EAST_HAND_TILES.length; handIndex += 1) {
    canonical[liveStartTileIndex + handIndex] = SMOKE_EAST_EAST_HAND_TILES[handIndex]!;
  }

  const fillTiles: TileId[] = [];
  for (const tileId of tileset.wallTileIds) {
    let remaining = counts.get(tileId) ?? 0;
    while (remaining > 0) {
      fillTiles.push(tileId);
      remaining -= 1;
      counts.set(tileId, remaining);
    }
  }
  let fillIndex = 0;
  for (let slotIndex = 0; slotIndex < canonical.length; slotIndex += 1) {
    if (canonical[slotIndex] !== undefined) {
      continue;
    }
    const nextTileId = fillTiles[fillIndex];
    if (nextTileId === undefined) {
      throw new Error('smoke east ankan deal: canonical wall fill ran out of tiles');
    }
    canonical[slotIndex] = nextTileId;
    fillIndex += 1;
  }

  return {
    diceRoll: SMOKE_EAST_ANKAN_DICE_ROLL,
    wallBreak: SMOKE_EAST_ANKAN_WALL_BREAK,
    shuffledTileIds: canonical,
  };
}
