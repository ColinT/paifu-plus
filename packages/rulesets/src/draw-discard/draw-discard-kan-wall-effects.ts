import { GameActionKind, MeldKind } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { TileGameAction } from '@paifu/riichi-core';
import {
  getDeadWallTileCountForWallPolicy,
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
  getRiichiKanDoraIndicatorDeadWallIndex,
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
