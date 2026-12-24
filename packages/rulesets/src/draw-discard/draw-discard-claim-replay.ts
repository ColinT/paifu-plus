import { GameActionKind, KyokuTurnPhase, MeldedTileOrigin, MeldKind } from '@paifu/game-protocol';
import {
  ClaimWindowKind,
  getOpenCallSeatRelation,
  isPlayerInRiichi,
  kyokuStateSharedFields,
  LatestDiscardOrCallLocationKind,
  getNextOriginalSeat,
  OpenCallTilePlacementMode,
  OriginalSeat,
  ORIGINAL_SEATS_COMPASS_ORDER,
  sortHand,
  type KyokuLastDiscard,
  type KyokuState,
  type LatestDiscardOrCallLocation,
  type MatchOpenCallPolicy,
  type MatchRuleset,
  type PlayerMeldedTile,
  type PlayerOpenMeld,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';
import { isSameTileGameAction } from './tile-game-action-equality.js';
import { getChiCallPairsFromConcealed, getRankOrderedChiMeldTiles } from './chi-call-detection.js';
import {
  getCatalogOrderedMeldTiles,
  getOrderedMeldTiles,
  removeTilesFromConcealed,
} from './open-call-meld-tiles.js';
import { getPonTileCombinationsFromConcealed } from './pon-call-detection.js';
import { getDaiminkanTileCombinationsFromConcealed } from './kan-call-detection.js';
import { withWallAndDeadWallSynced } from './draw-discard-wall-state.js';
import { drawKanReplacementTileForKyokuState } from './draw-discard-kan-wall-effects.js';
import {
  acceptPendingRiichiDeclaration,
  clearRiichiDeclaredThisTurnOnKyoku,
  voidIppatsuOnOpenCall,
} from './draw-discard-riichi-replay.js';
import { applyRonWin, isPlayerRonLegal } from './draw-discard-win-replay.js';
import { getTileEquivalentOptions } from './tile-equivalence.js';

const NON_DISCARDER_SEAT_COUNT = ORIGINAL_SEATS_COMPASS_ORDER.length - 1;

function getOpenCallPolicy(ruleset: MatchRuleset): MatchOpenCallPolicy | null {
  return ruleset.openCallPolicy;
}

function isCallKindEnabled(
  policy: MatchOpenCallPolicy,
  kind: GameActionKind.Pon | GameActionKind.Chi | GameActionKind.Daiminkan,
): boolean {
  return policy.callKindPriorityHighestFirst.includes(kind);
}

function getClaimSeatsInResponseOrder(lastDiscarder: OriginalSeat): OriginalSeat[] {
  const seats: OriginalSeat[] = [];
  let seat = getNextOriginalSeat(lastDiscarder);
  for (let index = 0; index < NON_DISCARDER_SEAT_COUNT; index += 1) {
    seats.push(seat);
    seat = getNextOriginalSeat(seat);
  }
  return seats;
}

function getSeatResponseOrderFromDiscarder(
  lastDiscarder: OriginalSeat,
  seat: OriginalSeat,
): number {
  const seatsInOrder = getClaimSeatsInResponseOrder(lastDiscarder);
  const orderIndex = seatsInOrder.indexOf(seat);
  if (orderIndex < 0) {
    throw new Error('seat is not eligible to respond in claim window');
  }
  return orderIndex;
}

function hasSeatRespondedToClaimWindow(state: KyokuState, seat: OriginalSeat): boolean {
  return state.claimPasses.has(seat) || state.claimWindowCalls.has(seat);
}

function allClaimSeatsResponded(state: KyokuState, lastDiscarder: OriginalSeat): boolean {
  return getClaimSeatsInResponseOrder(lastDiscarder).every((seat) =>
    hasSeatRespondedToClaimWindow(state, seat),
  );
}

function clearClaimWindowFields(state: KyokuState): ReturnType<typeof kyokuStateSharedFields> {
  return {
    ...kyokuStateSharedFields(state),
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
  };
}

function canSeatCallChi(lastDiscarder: OriginalSeat, seat: OriginalSeat): boolean {
  return seat === getNextOriginalSeat(lastDiscarder);
}

export function openClaimWindowAfterDiscard(
  state: KyokuState,
  discarder: OriginalSeat,
  tile: TileId,
): KyokuState {
  return {
    ...clearClaimWindowFields(state),
    phase: KyokuTurnPhase.ClaimWindow,
    lastDiscard: { seat: discarder, tileId: tile },
    claimWindowKind: ClaimWindowKind.Discard,
  };
}

export function openClaimWindowAfterKakan(
  state: KyokuState,
  kakanOriginalSeat: OriginalSeat,
  tileId: TileId,
): KyokuState {
  return {
    ...clearClaimWindowFields(state),
    phase: KyokuTurnPhase.ClaimWindow,
    lastDiscard: { seat: kakanOriginalSeat, tileId },
    claimWindowKind: ClaimWindowKind.Kakan,
  };
}

export function getLegalClaimWindowActions(
  state: KyokuState,
  seat: OriginalSeat,
  ruleset: MatchRuleset,
): TileGameAction[] {
  if (state.phase !== KyokuTurnPhase.ClaimWindow) {
    return [];
  }
  const policy = getOpenCallPolicy(ruleset);
  if (policy === null) {
    return [];
  }
  const lastDiscard = state.lastDiscard;
  if (lastDiscard.seat === seat) {
    return [];
  }
  if (hasSeatRespondedToClaimWindow(state, seat)) {
    return [];
  }

  const actions: TileGameAction[] = [{ kind: GameActionKind.Pass }];
  const player = state.players[seat];
  const calledTile = lastDiscard.tileId;
  const isKakanWindow = state.claimWindowKind === ClaimWindowKind.Kakan;
  const isRiichiLocked = isPlayerInRiichi(player.riichiDeclaration);

  if (!isKakanWindow && !isRiichiLocked && isCallKindEnabled(policy, GameActionKind.Pon)) {
    for (const tileIds of getPonTileCombinationsFromConcealed(
      player.concealedTileIds,
      calledTile,
    )) {
      actions.push({ kind: GameActionKind.Pon, tileIds });
    }
  }

  if (!isKakanWindow && !isRiichiLocked && isCallKindEnabled(policy, GameActionKind.Daiminkan)) {
    for (const tileIds of getDaiminkanTileCombinationsFromConcealed(
      player.concealedTileIds,
      calledTile,
    )) {
      actions.push({ kind: GameActionKind.Daiminkan, tileIds });
    }
  }

  if (
    !isKakanWindow &&
    !isRiichiLocked &&
    isCallKindEnabled(policy, GameActionKind.Chi) &&
    canSeatCallChi(lastDiscard.seat, seat)
  ) {
    for (const pair of getChiCallPairsFromConcealed(player.concealedTileIds, calledTile)) {
      actions.push({ kind: GameActionKind.Chi, tileIds: pair });
    }
  }

  if (
    policy.callKindPriorityHighestFirst.includes(GameActionKind.Ron) &&
    isPlayerRonLegal(state, player.originalSeat, calledTile)
  ) {
    actions.push({ kind: GameActionKind.Ron });
  }

  return actions;
}

function getCallKindPriorityRank(policy: MatchOpenCallPolicy, kind: GameActionKind): number {
  const index = policy.callKindPriorityHighestFirst.indexOf(kind);
  return index < 0 ? Number.POSITIVE_INFINITY : index;
}

function getWinningClaimSeat(
  state: KyokuState,
  lastDiscard: KyokuLastDiscard,
  policy: MatchOpenCallPolicy,
): OriginalSeat | null {
  let winningSeat: OriginalSeat | null = null;
  let winningPriority = Number.POSITIVE_INFINITY;
  let winningOrder = Number.POSITIVE_INFINITY;
  for (const [seat, action] of state.claimWindowCalls.entries()) {
    const priority = getCallKindPriorityRank(policy, action.kind);
    const order = getSeatResponseOrderFromDiscarder(lastDiscard.seat, seat);
    if (priority < winningPriority || (priority === winningPriority && order < winningOrder)) {
      winningSeat = seat;
      winningPriority = priority;
      winningOrder = order;
    }
  }
  return winningSeat;
}

/** Pops the claimed tile off the discarder's pond and reports whether it was a tsumogiri discard. */
function completeKakanAfterClaimWindow(
  state: KyokuState,
  lastDiscard: KyokuLastDiscard,
  ruleset: MatchRuleset,
): KyokuState {
  const player = state.players[lastDiscard.seat];
  const ponMeldIndex = player.melds.findIndex(
    (meld) =>
      meld.kind === MeldKind.Pon &&
      meld.tiles[0] !== undefined &&
      getTileEquivalentOptions(meld.tiles[0].tileId).includes(lastDiscard.tileId),
  );
  const ponMeld = player.melds[ponMeldIndex];
  if (ponMeldIndex < 0 || ponMeld === undefined) {
    throw new Error('kakan has no matching pon meld');
  }
  const upgradedMeld: PlayerOpenMeld = {
    kind: MeldKind.Kakan,
    tiles: [...ponMeld.tiles, { origin: MeldedTileOrigin.Added, tileId: lastDiscard.tileId }],
  };
  player.melds = [
    ...player.melds.slice(0, ponMeldIndex),
    upgradedMeld,
    ...player.melds.slice(ponMeldIndex + 1),
  ];
  const { drawn, wall } = drawKanReplacementTileForKyokuState(state, ruleset);
  player.concealedTileIds = sortHand(state.tileCatalog, player.concealedTileIds, drawn);
  player.lastDrawnTile = drawn;
  const wallSynced = withWallAndDeadWallSynced(state, wall, ruleset);
  return {
    ...clearClaimWindowFields(wallSynced),
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: lastDiscard.seat,
    latestDiscardOrCall: {
      kind: LatestDiscardOrCallLocationKind.Meld,
      seat: lastDiscard.seat,
      isKan: true,
    },
  };
}

function popLastDiscardFromPond(state: KyokuState, lastDiscard: KyokuLastDiscard): boolean {
  const discarder = state.players[lastDiscard.seat];
  const pondEntry = discarder.discards[discarder.discards.length - 1];
  if (pondEntry === undefined || pondEntry.tileId !== lastDiscard.tileId) {
    throw new Error('called tile is not the latest discard');
  }
  discarder.discards.pop();
  return pondEntry.isTsumogiri;
}

function getCalledTileSlotIndexForRotatedPlacement(
  winnerSeat: OriginalSeat,
  fromSeat: OriginalSeat,
  meldTileCount: number,
  ruleset: MatchRuleset,
): number {
  const seatRelation = getOpenCallSeatRelation(winnerSeat, fromSeat);
  return ruleset.getCalledTileSlotIndexForSeatRelation(seatRelation, meldTileCount);
}

function applyWinningOpenCall(
  state: KyokuState,
  winnerSeat: OriginalSeat,
  action: TileGameAction,
  lastDiscard: KyokuLastDiscard,
  tilePlacementMode: OpenCallTilePlacementMode,
  ruleset: MatchRuleset,
): KyokuState {
  if (action.kind === GameActionKind.Ron) {
    return applyRonWin(state, winnerSeat, lastDiscard);
  }
  acceptPendingRiichiDeclaration(state);
  clearRiichiDeclaredThisTurnOnKyoku(state);
  voidIppatsuOnOpenCall(state);
  const winner = state.players[winnerSeat];
  const calledTileId = lastDiscard.tileId;
  const isCalledTileTsumogiri = popLastDiscardFromPond(state, lastDiscard);
  const calledTile: PlayerMeldedTile = {
    origin: MeldedTileOrigin.FromDiscard,
    tileId: calledTileId,
    isTsumogiri: isCalledTileTsumogiri,
    fromOriginalSeat: lastDiscard.seat,
  };
  let meld: PlayerOpenMeld;
  let isDaiminkan = false;

  if (action.kind === GameActionKind.Pon) {
    removeTilesFromConcealed(winner.concealedTileIds, action.tileIds);
    const orderedPonMeldTiles =
      tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
        ? getOrderedMeldTiles(
            calledTile,
            action.tileIds,
            getCalledTileSlotIndexForRotatedPlacement(winnerSeat, lastDiscard.seat, 3, ruleset),
          )
        : getCatalogOrderedMeldTiles(state.tileCatalog, calledTile, action.tileIds);
    meld = {
      kind: MeldKind.Pon,
      tiles: orderedPonMeldTiles,
    };
  } else if (action.kind === GameActionKind.Chi) {
    removeTilesFromConcealed(winner.concealedTileIds, action.tileIds);
    const orderedChiMeldTiles =
      tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
        ? getOrderedMeldTiles(
            calledTile,
            action.tileIds,
            getCalledTileSlotIndexForRotatedPlacement(winnerSeat, lastDiscard.seat, 3, ruleset),
          )
        : getRankOrderedChiMeldTiles(calledTile, action.tileIds);
    meld = {
      kind: MeldKind.Chi,
      tiles: orderedChiMeldTiles,
    };
  } else if (action.kind === GameActionKind.Daiminkan) {
    removeTilesFromConcealed(winner.concealedTileIds, action.tileIds);
    const orderedDaiminkanMeldTiles =
      tilePlacementMode === OpenCallTilePlacementMode.SeatRelationRotated
        ? getOrderedMeldTiles(
            calledTile,
            action.tileIds,
            getCalledTileSlotIndexForRotatedPlacement(winnerSeat, lastDiscard.seat, 4, ruleset),
          )
        : getCatalogOrderedMeldTiles(state.tileCatalog, calledTile, action.tileIds);
    meld = {
      kind: MeldKind.Daiminkan,
      tiles: orderedDaiminkanMeldTiles,
    };
    isDaiminkan = true;
  } else {
    throw new Error(`unsupported open call kind ${action.kind as string}`);
  }

  winner.melds = [...winner.melds, meld];
  winner.concealedTileIds = sortHand(state.tileCatalog, winner.concealedTileIds);

  if (!isDaiminkan) {
    winner.lastDrawnTile = null;
    return {
      ...clearClaimWindowFields(state),
      phase: KyokuTurnPhase.Discard,
      turnOriginalSeat: winnerSeat,
      // The called tile is still the single most recently discarded tile — it has just moved
      // from the discarder's pond into the winner's newest meld. See LatestDiscardOrCallLocationKind.
      latestDiscardOrCall: {
        kind: LatestDiscardOrCallLocationKind.Meld,
        seat: winnerSeat,
        isKan: false,
      },
    };
  }

  // A kan always draws a replacement tile before the caller can discard.
  const { drawn, wall } = drawKanReplacementTileForKyokuState(state, ruleset);
  winner.concealedTileIds = sortHand(state.tileCatalog, winner.concealedTileIds, drawn);
  winner.lastDrawnTile = drawn;
  const wallSynced = withWallAndDeadWallSynced(state, wall, ruleset);
  return {
    ...clearClaimWindowFields(wallSynced),
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: winnerSeat,
    latestDiscardOrCall: {
      kind: LatestDiscardOrCallLocationKind.Meld,
      seat: winnerSeat,
      isKan: true,
    },
  };
}

export function applyClaimWindowPass(state: KyokuState, seat: OriginalSeat): KyokuState {
  if (state.phase !== KyokuTurnPhase.ClaimWindow) {
    throw new Error('pass outside claim window');
  }
  if (state.lastDiscard.seat === seat) {
    throw new Error('discarder cannot pass on own discard');
  }
  const nextPasses = new Set(state.claimPasses);
  nextPasses.add(seat);
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.ClaimWindow,
    lastDiscard: state.lastDiscard,
    claimWindowKind: state.claimWindowKind,
    claimPasses: nextPasses,
  };
}

export function applyClaimWindowCall(
  state: KyokuState,
  seat: OriginalSeat,
  action: TileGameAction,
  ruleset: MatchRuleset,
): KyokuState {
  if (state.phase !== KyokuTurnPhase.ClaimWindow) {
    throw new Error('call outside claim window');
  }
  const legal = getLegalClaimWindowActions(state, seat, ruleset);
  const allowed = legal.some((candidate) => isSameTileGameAction(candidate, action));
  if (!allowed) {
    throw new Error('illegal claim window action');
  }
  if (action.kind === GameActionKind.Pass) {
    return applyClaimWindowPass(state, seat);
  }
  const nextCalls = new Map(state.claimWindowCalls);
  nextCalls.set(seat, action);
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.ClaimWindow,
    lastDiscard: state.lastDiscard,
    claimWindowKind: state.claimWindowKind,
    claimWindowCalls: nextCalls,
  };
}

export function getStateAfterResolvingClaimWindowIfReady(
  state: KyokuState,
  ruleset: MatchRuleset,
  drawForSeat: (
    state: KyokuState,
    seat: OriginalSeat,
    latestDiscardOrCall: LatestDiscardOrCallLocation | null,
    boundRuleset: MatchRuleset,
  ) => KyokuState,
): KyokuState {
  if (state.phase !== KyokuTurnPhase.ClaimWindow) {
    return state;
  }
  const policy = getOpenCallPolicy(ruleset);
  if (policy === null) {
    throw new Error('claim window without open call policy');
  }
  const lastDiscard = state.lastDiscard;
  if (!allClaimSeatsResponded(state, lastDiscard.seat)) {
    return state;
  }

  const winningSeat = getWinningClaimSeat(state, lastDiscard, policy);
  if (winningSeat === null) {
    if (state.claimWindowKind === ClaimWindowKind.Kakan) {
      return completeKakanAfterClaimWindow(state, lastDiscard, ruleset);
    }
    const afterPass = clearClaimWindowFields(state);
    const nextSeat = getNextOriginalSeat(lastDiscard.seat);
    // Nobody called it: the tile stays put in the discarder's pond.
    const latestDiscardOrCall: LatestDiscardOrCallLocation = {
      kind: LatestDiscardOrCallLocationKind.Pond,
      seat: lastDiscard.seat,
    };
    return drawForSeat(
      {
        ...afterPass,
        phase: KyokuTurnPhase.Draw,
        turnOriginalSeat: lastDiscard.seat,
        latestDiscardOrCall,
      },
      nextSeat,
      latestDiscardOrCall,
      ruleset,
    );
  }

  const winningAction = state.claimWindowCalls.get(winningSeat);
  if (winningAction === undefined) {
    throw new Error('winning claim seat missing call action');
  }
  return applyWinningOpenCall(
    state,
    winningSeat,
    winningAction,
    lastDiscard,
    policy.tilePlacementMode,
    ruleset,
  );
}
