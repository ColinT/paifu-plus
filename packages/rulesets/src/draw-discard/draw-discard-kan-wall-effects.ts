import { GameActionKind, MeldKind } from '@paifu/game-protocol';
import type { TileGameAction } from '@paifu/riichi-core';
import {
  getDeadWallTileCountForWallPolicy,
  getOrderedIndexOfDeadWallTile,
  getWallDeadWallTileIds,
  KyokuEventKind,
  MatchWallPolicyKind,
  revealWallTileAtOrderedIndex,
  type DoraRevealedKyokuEvent,
  type KyokuState,
  type MatchRuleset,
  type Wall,
} from '@paifu/riichi-core';
import { getRiichiKanDoraIndicatorDeadWallIndex } from './riichi-dead-wall-layout.js';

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
  const kanOrdinal = state.doraIndicatorTileIds.length;
  const deadWallIndex = getRiichiKanDoraIndicatorDeadWallIndex(kanOrdinal);
  if (deadWallIndex < 0) {
    return [];
  }
  const deadWallTileCount = getDeadWallTileCountForWallPolicy(ruleset.wallPolicy);
  const deadWallTileIds = getWallDeadWallTileIds(wallAfterRinshan, deadWallTileCount);
  const indicatorTileId = deadWallTileIds[deadWallIndex];
  if (indicatorTileId === undefined) {
    throw new Error('kan-dora indicator missing from dead wall');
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
  const deadWallIndex = state.deadWallTileIds.indexOf(event.tileId);
  let wall = state.wall;
  if (deadWallIndex >= 0) {
    const orderedIndex = getOrderedIndexOfDeadWallTile(wall, deadWallTileCount, deadWallIndex);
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
