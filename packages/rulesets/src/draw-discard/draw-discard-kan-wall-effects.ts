import { GameActionKind, MeldKind } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { TileGameAction } from '@paifu/riichi-core';
import {
  drawDeadWallTileAtOrderedIndex,
  drawKanReplacementTile,
  getDeadWallTileCountForWallPolicy,
  ORIGINAL_SEATS_COMPASS_ORDER,
  getOrderedIndexOfWallTileAtPerimeterStack,
  getWallDeadWallTileIds,
  KyokuEventKind,
  MatchWallPolicyKind,
  revealWallTileAtOrderedIndex,
  type DoraRevealedKyokuEvent,
  type KyokuState,
  type MatchRuleset,
  type Wall,
} from '@paifu/riichi-core';
import {
  getDeadWallPhysicalPositionAtLayoutOrdinal,
  getRiichiDeadWallSlotOrdinal,
  getRiichiKanDoraIndicatorDeadWallIndex,
  RiichiDeadWallSlotIndex,
} from './riichi-dead-wall-layout.js';

function getKanDoraLayoutOrdinalForState(state: KyokuState): number | null {
  const kanCountAfterDeal = state.doraIndicatorTileIds.length;
  if (kanCountAfterDeal <= 0) {
    return null;
  }
  const layoutOrdinal = getRiichiKanDoraIndicatorDeadWallIndex(kanCountAfterDeal);
  return layoutOrdinal < 0 ? null : layoutOrdinal;
}

function getIndicatorTileIdFromFrozenLayout(
  state: KyokuState,
  wall: Wall,
  layoutOrdinal: number,
): TileId | null {
  const physical = getDeadWallPhysicalPositionAtLayoutOrdinal(
    state.riichiDeadWallSlotLayout,
    layoutOrdinal,
  );
  if (physical === null) {
    return null;
  }
  const orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
    wall,
    physical.stackIndex,
    physical.positionInStack,
  );
  if (orderedIndex < 0) {
    return null;
  }
  const wallTile = wall.orderedTiles[orderedIndex];
  return wallTile?.tileId ?? null;
}

const RINSHAN_SLOTS_IN_DRAW_ORDER: readonly RiichiDeadWallSlotIndex[] = [
  RiichiDeadWallSlotIndex.Rinshan0,
  RiichiDeadWallSlotIndex.Rinshan1,
  RiichiDeadWallSlotIndex.Rinshan2,
  RiichiDeadWallSlotIndex.Rinshan3,
];

function getKanMeldCount(state: KyokuState): number {
  let kanMeldCount = 0;
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    for (const meld of state.players[originalSeat].melds) {
      if (
        meld.kind === MeldKind.Ankan ||
        meld.kind === MeldKind.Kakan ||
        meld.kind === MeldKind.Daiminkan
      ) {
        kanMeldCount += 1;
      }
    }
  }
  return kanMeldCount;
}

/**
 * Replacement draw for a kan whose meld is already on the player. Riichi dead wall: the tile at
 * the frozen physical rinshan slot for this kan (same system as kan-dora). Other policies: legacy.
 */
export function drawKanReplacementTileForKyokuState(
  state: KyokuState,
  ruleset: MatchRuleset,
): { drawn: TileId; wall: Wall } {
  if (
    ruleset.wallPolicy !== MatchWallPolicyKind.RiichiFourteenTileDeadWall ||
    state.riichiDeadWallSlotLayout.length === 0
  ) {
    return drawKanReplacementTile(state.wall, ruleset.wallPolicy);
  }
  const kanIndex = getKanMeldCount(state) - 1;
  const rinshanSlot = RINSHAN_SLOTS_IN_DRAW_ORDER[kanIndex];
  if (rinshanSlot === undefined) {
    throw new Error('kan count exceeds available rinshan slots');
  }
  const physical = getDeadWallPhysicalPositionAtLayoutOrdinal(
    state.riichiDeadWallSlotLayout,
    getRiichiDeadWallSlotOrdinal(rinshanSlot),
  );
  if (physical === null) {
    throw new Error('rinshan slot missing from frozen dead-wall layout');
  }
  const orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
    state.wall,
    physical.stackIndex,
    physical.positionInStack,
  );
  if (orderedIndex < 0) {
    throw new Error('rinshan tile missing from wall at frozen slot');
  }
  return drawDeadWallTileAtOrderedIndex(
    state.wall,
    orderedIndex,
    getDeadWallTileCountForWallPolicy(ruleset.wallPolicy),
  );
}

export function createKanDoraRevealEventsForRuleset(
  state: KyokuState,
  wallAfterRinshan: Wall,
  ruleset: MatchRuleset,
  kanMeldKind: MeldKind,
): readonly DoraRevealedKyokuEvent[] {
  if (!ruleset.isKanDoraIndicatorRevealedForKan(kanMeldKind)) {
    return [];
  }
  if (ruleset.wallPolicy !== MatchWallPolicyKind.RiichiFourteenTileDeadWall) {
    return [];
  }
  const layoutOrdinal = getKanDoraLayoutOrdinalForState(state);
  if (layoutOrdinal === null) {
    return [];
  }
  const indicatorTileId = getIndicatorTileIdFromFrozenLayout(
    state,
    wallAfterRinshan,
    layoutOrdinal,
  );
  if (indicatorTileId === null) {
    throw new Error('kan-dora indicator missing from frozen dead-wall layout');
  }
  if (state.doraIndicatorTileIds.includes(indicatorTileId)) {
    return [];
  }
  return [{ kind: KyokuEventKind.DoraRevealed, tileId: indicatorTileId }];
}

export function applyDoraRevealedEvent(
  state: KyokuState,
  event: DoraRevealedKyokuEvent,
  ruleset: MatchRuleset,
): KyokuState {
  if (state.doraIndicatorTileIds.includes(event.tileId)) {
    return state;
  }
  const deadWallTileCount = getDeadWallTileCountForWallPolicy(ruleset.wallPolicy);
  let wall = state.wall;
  let orderedIndex = -1;
  if (
    ruleset.wallPolicy === MatchWallPolicyKind.RiichiFourteenTileDeadWall &&
    state.riichiDeadWallSlotLayout.length > 0
  ) {
    const layoutOrdinal = getKanDoraLayoutOrdinalForState(state);
    if (layoutOrdinal !== null) {
      const physical = getDeadWallPhysicalPositionAtLayoutOrdinal(
        state.riichiDeadWallSlotLayout,
        layoutOrdinal,
      );
      if (physical !== null) {
        orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
          wall,
          physical.stackIndex,
          physical.positionInStack,
        );
      }
    }
  }
  if (orderedIndex >= 0) {
    wall = revealWallTileAtOrderedIndex(wall, orderedIndex);
  }
  return {
    ...state,
    wall,
    doraIndicatorTileIds: [...state.doraIndicatorTileIds, event.tileId],
    deadWallTileIds: [...getWallDeadWallTileIds(wall, deadWallTileCount)],
  };
}

export function createKanDoraRevealEventsAfterPlayerAction(
  stateBefore: KyokuState,
  stateAfter: KyokuState,
  action: TileGameAction,
  ruleset: MatchRuleset,
): readonly DoraRevealedKyokuEvent[] {
  let kanMeldKind: MeldKind | null = null;
  if (action.kind === GameActionKind.Ankan) {
    kanMeldKind = MeldKind.Ankan;
  } else if (action.kind === GameActionKind.Kakan) {
    kanMeldKind = MeldKind.Kakan;
  } else if (action.kind === GameActionKind.Daiminkan) {
    kanMeldKind = MeldKind.Daiminkan;
  }
  if (kanMeldKind === null) {
    return [];
  }
  return createKanDoraRevealEventsForRuleset(stateBefore, stateAfter.wall, ruleset, kanMeldKind);
}
