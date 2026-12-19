import { MeldKind } from '@paifu/game-protocol';
import type { TileId } from '@paifu/tiles';
import type { TileGameAction } from '@paifu/riichi-core';
import {
  drawDeadWallTileAtOrderedIndex,
  drawReplacementTileFromWallBack,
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
  type RulesetSpecialWallSlots,
  type Wall,
  type WallStackTilePosition,
} from '@paifu/riichi-core';
import {
  getRulesetSpecialWallSlotPosition,
  KAN_DORA_INDICATOR_WALL_SLOTS_AFTER_DEAL,
  KAN_URA_INDICATOR_WALL_SLOTS_AFTER_DEAL,
  RiichiDeadWallSlotIndex,
} from './riichi-dead-wall-layout.js';

function getWallStackPositionForKanIndicatorAfterDeal(
  rulesetSpecialWallSlots: RulesetSpecialWallSlots,
  kanIndicatorSlotsAfterDeal: readonly RiichiDeadWallSlotIndex[],
  kanCountAfterDeal: number,
): WallStackTilePosition | undefined {
  if (kanCountAfterDeal <= 0) {
    return undefined;
  }
  const slotKey = kanIndicatorSlotsAfterDeal[kanCountAfterDeal - 1];
  if (slotKey === undefined) {
    return undefined;
  }
  return getRulesetSpecialWallSlotPosition(rulesetSpecialWallSlots, slotKey);
}

function getKanDoraIndicatorStackPositionForState(
  state: KyokuState,
): WallStackTilePosition | undefined {
  return getWallStackPositionForKanIndicatorAfterDeal(
    state.rulesetSpecialWallSlots,
    KAN_DORA_INDICATOR_WALL_SLOTS_AFTER_DEAL,
    state.doraIndicatorTileIds.length,
  );
}

function getIndicatorTileIdFromSpecialWallSlot(
  state: KyokuState,
  wall: Wall,
  stackPosition: WallStackTilePosition,
): TileId | null {
  const orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
    wall,
    stackPosition.stackIndex,
    stackPosition.positionInStack,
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
  if (ruleset.wallPolicy === MatchWallPolicyKind.NoDeadWall) {
    return drawReplacementTileFromWallBack(state.wall);
  }
  const kanIndex = getKanMeldCount(state) - 1;
  const rinshanSlot = RINSHAN_SLOTS_IN_DRAW_ORDER[kanIndex];
  if (rinshanSlot === undefined) {
    throw new Error('kan count exceeds available rinshan slots');
  }
  const stackPosition = getRulesetSpecialWallSlotPosition(
    state.rulesetSpecialWallSlots,
    rinshanSlot,
  );
  if (stackPosition === undefined) {
    throw new Error('rinshan slot missing from ruleset special wall slots');
  }
  const orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
    state.wall,
    stackPosition.stackIndex,
    stackPosition.positionInStack,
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
  const stackPosition = getKanDoraIndicatorStackPositionForState(state);
  if (stackPosition === undefined) {
    return [];
  }
  const indicatorTileId = getIndicatorTileIdFromSpecialWallSlot(
    state,
    wallAfterRinshan,
    stackPosition,
  );
  if (indicatorTileId === null) {
    throw new Error('kan-dora indicator missing from ruleset special wall slot');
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
    Object.keys(state.rulesetSpecialWallSlots).length > 0
  ) {
    const stackPosition = getKanDoraIndicatorStackPositionForState(state);
    if (stackPosition !== undefined) {
      orderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
        wall,
        stackPosition.stackIndex,
        stackPosition.positionInStack,
      );
    }
  }
  if (orderedIndex >= 0) {
    wall = revealWallTileAtOrderedIndex(wall, orderedIndex);
  }
  const uraIndicatorTileIds = [...state.uraIndicatorTileIds];
  if (
    ruleset.wallPolicy === MatchWallPolicyKind.RiichiFourteenTileDeadWall &&
    Object.keys(state.rulesetSpecialWallSlots).length > 0
  ) {
    const uraStackPosition = getWallStackPositionForKanIndicatorAfterDeal(
      state.rulesetSpecialWallSlots,
      KAN_URA_INDICATOR_WALL_SLOTS_AFTER_DEAL,
      state.doraIndicatorTileIds.length,
    );
    if (uraStackPosition !== undefined) {
      const uraOrderedIndex = getOrderedIndexOfWallTileAtPerimeterStack(
        wall,
        uraStackPosition.stackIndex,
        uraStackPosition.positionInStack,
      );
      const uraWallTile = uraOrderedIndex >= 0 ? wall.orderedTiles[uraOrderedIndex] : undefined;
      if (uraWallTile !== undefined && !uraIndicatorTileIds.includes(uraWallTile.tileId)) {
        uraIndicatorTileIds.push(uraWallTile.tileId);
      }
    }
  }
  return {
    ...state,
    wall,
    doraIndicatorTileIds: [...state.doraIndicatorTileIds, event.tileId],
    uraIndicatorTileIds,
    deadWallTileIds: [...getWallDeadWallTileIds(wall, deadWallTileCount)],
  };
}

function getKanMeldKindIfCountIncreased(
  stateBefore: KyokuState,
  stateAfter: KyokuState,
): MeldKind | null {
  if (getKanMeldCount(stateAfter) <= getKanMeldCount(stateBefore)) {
    return null;
  }
  for (const originalSeat of ORIGINAL_SEATS_COMPASS_ORDER) {
    const beforeMelds = stateBefore.players[originalSeat].melds;
    const afterMelds = stateAfter.players[originalSeat].melds;
    if (afterMelds.length > beforeMelds.length) {
      const newest = afterMelds[afterMelds.length - 1];
      if (
        newest !== undefined &&
        (newest.kind === MeldKind.Ankan ||
          newest.kind === MeldKind.Kakan ||
          newest.kind === MeldKind.Daiminkan)
      ) {
        return newest.kind;
      }
    }
    for (let meldIndex = 0; meldIndex < afterMelds.length; meldIndex += 1) {
      const beforeMeld = beforeMelds[meldIndex];
      const afterMeld = afterMelds[meldIndex];
      if (
        beforeMeld !== undefined &&
        afterMeld !== undefined &&
        beforeMeld.kind === MeldKind.Pon &&
        afterMeld.kind === MeldKind.Kakan
      ) {
        return MeldKind.Kakan;
      }
    }
  }
  return null;
}

export function createKanDoraRevealEventsAfterPlayerAction(
  stateBefore: KyokuState,
  stateAfter: KyokuState,
  _action: TileGameAction,
  ruleset: MatchRuleset,
): readonly DoraRevealedKyokuEvent[] {
  const kanMeldKind = getKanMeldKindIfCountIncreased(stateBefore, stateAfter);
  if (kanMeldKind === null) {
    return [];
  }
  return createKanDoraRevealEventsForRuleset(stateBefore, stateAfter.wall, ruleset, kanMeldKind);
}
