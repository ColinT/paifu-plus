import {
  DiscardSource,
  GameActionKind,
  HandEndKind,
  KyokuTurnPhase,
  MeldedTileOrigin,
  MeldKind,
  PlayerRiichiDeclaration,
} from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  drawFromWall,
  getWallLiveTileIds,
  getKyokuEventsSinceLatestDeal,
  latestDealEvent,
  getNextOriginalSeat,
  type MatchContext,
  type MatchRecord,
  OriginalSeat,
  gameActionFromWire,
  kyokuStateSharedFields,
  LatestDiscardOrCallLocationKind,
  getLiveWallTileCount,
  isPlayerInRiichi,
  isPlayerMenzen,
  removeDiscardedTile,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  KyokuEventKind,
  type LatestDiscardOrCallLocation,
  type PlayerMeldedTile,
  type PlayerOpenMeld,
  type PlayerState,
  type MatchRuleset,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';
import { createWallFromDealEvent } from './draw-discard-wall.js';
import {
  applyDoraRevealedEvent,
  drawKanReplacementTileForKyokuState,
} from './draw-discard-kan-wall-effects.js';
import {
  getDeadWallTileCountForRuleset,
  withWallAndDeadWallSynced,
} from './draw-discard-wall-state.js';
import {
  applyClaimWindowCall,
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
  openClaimWindowAfterKakan,
  getStateAfterResolvingClaimWindowIfReady,
} from './draw-discard-claim-replay.js';
import {
  getAnkanTileGroupsFromConcealed,
  getKakanTileIdsForExistingPonMelds,
} from './kan-call-detection.js';
import { removeTilesFromConcealed } from './open-call-meld-tiles.js';
import { getTileEquivalentOptions } from './tile-equivalence.js';
import { getChiitoitsuModeForMatchRuleset } from './draw-discard-ruleset.js';
import {
  acceptPendingRiichiDeclaration,
  applyRiichiDeclaration,
  clearRiichiDeclaredThisTurnOnKyoku,
  getRyuukyokuHandEndScoreFields,
  isLegalRiichiDeclaration,
  voidIppatsuIfDeclarerDiscards,
} from './draw-discard-riichi-replay.js';
import { applyTsumoWin, isPlayerAgariOnTsumo } from './draw-discard-win-replay.js';
import { getForbiddenKuikaeDiscardTileIds } from './get-forbidden-kuikae-discard-tile-ids.js';
import { getLegalRiichiDiscardTileIds } from './is-player-tenpai.js';
import { RIICHI_MINIMUM_LIVE_WALL_TILE_COUNT, RIICHI_STICK_POINTS } from './riichi-stick.js';

function emptyPlayer(originalSeat: OriginalSeat, score: number): PlayerState {
  return {
    originalSeat,
    playerId: '',
    displayName: '',
    score,
    concealedTileIds: [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichiDeclaration: PlayerRiichiDeclaration.None,
  };
}

function stateFromDeal(
  deal: DealKyokuEvent,
  ruleset: MatchRuleset,
  match: MatchContext,
): KyokuState {
  const catalog = ruleset.tileset.catalog;
  const dealerOriginalSeat = deal.dealerOriginalSeat;
  const players = createKyokuPlayers((originalSeat) =>
    emptyPlayer(originalSeat, match.scores.get(originalSeat) ?? ruleset.startingScore),
  );

  for (const originalSeat of [
    OriginalSeat.East,
    OriginalSeat.South,
    OriginalSeat.West,
    OriginalSeat.North,
  ]) {
    const tiles = deal.concealed[originalSeat];
    if (!tiles) continue;
    players[originalSeat].concealedTileIds = [...tiles];
    if (originalSeat === dealerOriginalSeat && tiles.length === ruleset.normalHandSize) {
      players[originalSeat].lastDrawnTile = tiles[tiles.length - 1] ?? null;
    }
  }

  return {
    tileCatalog: catalog,
    chiitoitsuMode: getChiitoitsuModeForMatchRuleset(ruleset),
    round: deal.roundIndex,
    honba: deal.honba,
    riichiSticks: deal.riichiSticks,
    dealerOriginalSeat,
    diceRoll: deal.diceRoll,
    players,
    wall: createWallFromDealEvent(deal, ruleset),
    deadWallTileIds: [...deal.deadWallTileIds],
    rulesetSpecialWallSlots: { ...deal.rulesetSpecialWallSlots },
    doraIndicatorTileIds: [...deal.doraIndicatorTileIds],
    uraIndicatorTileIds: [...deal.uraIndicatorTileIds],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: dealerOriginalSeat,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    riichiDeclaredThisTurnOriginalSeat: null,
    ippatsuEligibleOriginalSeat: null,
  };
}

function endExhaustive(state: KyokuState, ruleset: MatchRuleset): KyokuState {
  const scoreFields = getRyuukyokuHandEndScoreFields(state, ruleset);
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: scoreFields.scoreDeltas,
      payments: scoreFields.payments,
      tenpaiSeats: [...scoreFields.tenpaiSeats],
    },
  };
}

function drawForSeat(
  state: KyokuState,
  originalSeat: OriginalSeat,
  latestDiscardOrCall: LatestDiscardOrCallLocation | null,
  ruleset: MatchRuleset,
): KyokuState {
  acceptPendingRiichiDeclaration(state);
  clearRiichiDeclaredThisTurnOnKyoku(state);
  const deadWallTileCount = getDeadWallTileCountForRuleset(ruleset);
  if (getWallLiveTileIds(state.wall, deadWallTileCount).length === 0) {
    return endExhaustive(state, ruleset);
  }
  const catalog = state.tileCatalog;
  const drawn = drawFromWall(state.wall, 1, deadWallTileCount);
  const tile = drawn.drawn[0];
  if (tile === undefined) {
    throw new Error('draw from wall returned no tile');
  }
  const player = state.players[originalSeat];
  player.concealedTileIds = sortHand(catalog, player.concealedTileIds, tile);
  player.lastDrawnTile = tile;
  const wallSynced = withWallAndDeadWallSynced(state, drawn.wall, ruleset);
  return {
    ...kyokuStateSharedFields(wallSynced),
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: originalSeat,
    latestDiscardOrCall,
  };
}

function applyDiscardToPond(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  source: DiscardSource,
): void {
  const player = state.players[originalSeat];
  removeDiscardedTile(player, tileId, source);
  player.concealedTileIds = sortHand(state.tileCatalog, player.concealedTileIds);
  player.discards.push({ tileId, isTsumogiri: source === DiscardSource.Tsumogiri });
  player.lastDrawnTile = null;
}

function continueAfterDiscard(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  ruleset: MatchRuleset,
): KyokuState {
  if (ruleset.openCallPolicy === null) {
    const latestDiscardOrCall: LatestDiscardOrCallLocation = {
      kind: LatestDiscardOrCallLocationKind.Pond,
      seat: originalSeat,
    };
    const afterDiscard: KyokuState = {
      ...kyokuStateSharedFields(state),
      phase: KyokuTurnPhase.Draw,
      turnOriginalSeat: originalSeat,
      latestDiscardOrCall,
    };
    return drawForSeat(
      afterDiscard,
      getNextOriginalSeat(originalSeat),
      latestDiscardOrCall,
      ruleset,
    );
  }

  return openClaimWindowAfterDiscard(state, originalSeat, tileId);
}

function applyDiscard(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  source: DiscardSource,
  ruleset: MatchRuleset,
): KyokuState {
  if (state.phase !== KyokuTurnPhase.Discard) {
    throw new Error('discard outside discard phase');
  }
  applyDiscardToPond(state, originalSeat, tileId, source);
  voidIppatsuIfDeclarerDiscards(state, originalSeat);
  return continueAfterDiscard(state, originalSeat, tileId, ruleset);
}

function applyRiichiDeclareAndDiscard(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileId: TileId,
  source: DiscardSource,
  ruleset: MatchRuleset,
): KyokuState {
  if (!isLegalRiichiDeclaration(state, originalSeat, tileId, source, ruleset)) {
    throw new Error('illegal riichi declaration');
  }
  applyRiichiDeclaration(state, originalSeat);
  applyDiscardToPond(state, originalSeat, tileId, source);
  return continueAfterDiscard(state, originalSeat, tileId, ruleset);
}

function applySelfAnkan(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tileIds: readonly [TileId, TileId, TileId, TileId],
  ruleset: MatchRuleset,
): KyokuState {
  const player = state.players[originalSeat];
  removeTilesFromConcealed(player.concealedTileIds, tileIds);
  const meldTiles: PlayerMeldedTile[] = tileIds.map((tileId) => ({
    origin: MeldedTileOrigin.FromHand,
    tileId,
  }));
  const meld: PlayerOpenMeld = { kind: MeldKind.Ankan, tiles: meldTiles };
  player.melds = [...player.melds, meld];

  const { drawn, wall } = drawKanReplacementTileForKyokuState(state, ruleset);
  player.concealedTileIds = sortHand(state.tileCatalog, player.concealedTileIds, drawn);
  player.lastDrawnTile = drawn;
  const wallSynced = withWallAndDeadWallSynced(state, wall, ruleset);
  return {
    ...kyokuStateSharedFields(wallSynced),
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: originalSeat,
    latestDiscardOrCall: {
      kind: LatestDiscardOrCallLocationKind.Meld,
      seat: originalSeat,
      isKan: true,
    },
  };
}

function applySelfKakan(state: KyokuState, originalSeat: OriginalSeat, tileId: TileId): KyokuState {
  const player = state.players[originalSeat];
  const ponMeldIndex = player.melds.findIndex(
    (meld) =>
      meld.kind === MeldKind.Pon &&
      meld.tiles[0] !== undefined &&
      getTileEquivalentOptions(meld.tiles[0].tileId).includes(tileId),
  );
  if (ponMeldIndex < 0) {
    throw new Error('kakan has no matching pon meld');
  }
  removeTilesFromConcealed(player.concealedTileIds, [tileId]);
  player.concealedTileIds = sortHand(state.tileCatalog, player.concealedTileIds);
  player.lastDrawnTile = null;
  return openClaimWindowAfterKakan(state, originalSeat, tileId);
}

function applyPlayerActionToState(
  state: KyokuState,
  originalSeat: OriginalSeat,
  action: TileGameAction,
  ruleset: MatchRuleset,
): KyokuState {
  if (action.kind === GameActionKind.Discard) {
    return applyDiscard(state, originalSeat, action.tileId, action.source, ruleset);
  }
  if (action.kind === GameActionKind.Ankan) {
    return applySelfAnkan(state, originalSeat, action.tileIds, ruleset);
  }
  if (action.kind === GameActionKind.Kakan) {
    return applySelfKakan(state, originalSeat, action.tileId);
  }
  if (
    action.kind === GameActionKind.Pass ||
    action.kind === GameActionKind.Pon ||
    action.kind === GameActionKind.Chi ||
    action.kind === GameActionKind.Daiminkan ||
    action.kind === GameActionKind.Ron
  ) {
    const afterCall = applyClaimWindowCall(state, originalSeat, action, ruleset);
    return getStateAfterResolvingClaimWindowIfReady(afterCall, ruleset, drawForSeat);
  }
  if (action.kind === GameActionKind.Tsumo) {
    return applyTsumoWin(state, originalSeat, ruleset);
  }
  if (action.kind === GameActionKind.Riichi) {
    return applyRiichiDeclareAndDiscard(state, originalSeat, action.tileId, action.source, ruleset);
  }
  throw new Error(`unsupported action ${action.kind as string}`);
}

export function replayDrawDiscardKyoku(record: MatchRecord, ruleset: MatchRuleset): KyokuState {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyoku log missing deal');
  }
  let state = stateFromDeal(deal, ruleset, record.match);
  const kyokuEvents = getKyokuEventsSinceLatestDeal(record.kyokuLog);

  for (const event of kyokuEvents) {
    if (event.kind === KyokuEventKind.PlayerAction) {
      const decoded = gameActionFromWire(state.tileCatalog, event.action);
      state = applyPlayerActionToState(state, event.seat, decoded, ruleset);
      if (state.phase === KyokuTurnPhase.Ended) break;
    }
    if (event.kind === KyokuEventKind.DoraRevealed) {
      state = applyDoraRevealedEvent(state, event, ruleset);
    }
    if (event.kind === KyokuEventKind.HandEnd) {
      if (state.phase !== KyokuTurnPhase.Ended) {
        const scoreFields = getRyuukyokuHandEndScoreFields(state, ruleset);
        state = {
          ...kyokuStateSharedFields(state),
          phase: KyokuTurnPhase.Ended,
          handEnd: {
            kind: HandEndKind.Ryuukyoku,
            scoreDeltas: scoreFields.scoreDeltas,
            payments: scoreFields.payments,
            tenpaiSeats: [...scoreFields.tenpaiSeats],
          },
        };
      }
    }
  }

  return state;
}

export function getLegalDiscardActions(
  state: KyokuState,
  originalSeat: OriginalSeat,
): TileGameAction[] {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== originalSeat) return [];
  const player = state.players[originalSeat];
  const actions: TileGameAction[] = [];
  if (isPlayerInRiichi(player.riichiDeclaration)) {
    const drawnTileId = player.lastDrawnTile;
    if (drawnTileId !== null && player.concealedTileIds.includes(drawnTileId)) {
      actions.push({
        kind: GameActionKind.Discard,
        tileId: drawnTileId,
        source: DiscardSource.Tsumogiri,
      });
    }
    return actions;
  }
  const forbiddenKuikaeTileIds = getForbiddenKuikaeDiscardTileIds(state, originalSeat);
  const seen = new Set<TileId>();
  for (const tileId of player.concealedTileIds) {
    if (seen.has(tileId)) continue;
    if (forbiddenKuikaeTileIds.has(tileId)) continue;
    seen.add(tileId);
    const source =
      player.lastDrawnTile !== null && tileId === player.lastDrawnTile
        ? DiscardSource.Tsumogiri
        : DiscardSource.Tedashi;
    actions.push({ kind: GameActionKind.Discard, tileId, source });
  }
  return actions;
}

function getLegalRiichiActions(
  state: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): TileGameAction[] {
  const player = state.players[originalSeat];
  if (isPlayerInRiichi(player.riichiDeclaration) || !isPlayerMenzen(player)) {
    return [];
  }
  if (player.score < RIICHI_STICK_POINTS) {
    return [];
  }
  const liveWallTileCount = getLiveWallTileCount(state.wall, state.deadWallTileIds.length);
  if (liveWallTileCount < RIICHI_MINIMUM_LIVE_WALL_TILE_COUNT) {
    return [];
  }
  const discardActions = getLegalDiscardActions(state, originalSeat);
  const tenpaiDiscardTileIds = new Set(getLegalRiichiDiscardTileIds(state, originalSeat, ruleset));
  const actions: TileGameAction[] = [];
  for (const discardAction of discardActions) {
    if (discardAction.kind !== GameActionKind.Discard) {
      continue;
    }
    if (!tenpaiDiscardTileIds.has(discardAction.tileId)) {
      continue;
    }
    actions.push({
      kind: GameActionKind.Riichi,
      tileId: discardAction.tileId,
      source: discardAction.source,
    });
  }
  return actions;
}

/**
 * Ankan and kakan are self-declared on the player's own turn, not subject to the ruleset's
 * open-call policy (that policy governs other seats calling pon/chi/daiminkan on *your*
 * discard, not your own kan) — so these are always offered alongside a discard, every ruleset.
 */
function getLegalSelfKanActions(state: KyokuState, originalSeat: OriginalSeat): TileGameAction[] {
  const player = state.players[originalSeat];
  if (isPlayerInRiichi(player.riichiDeclaration)) {
    return [];
  }
  const actions: TileGameAction[] = [];
  for (const tileIds of getAnkanTileGroupsFromConcealed(player.concealedTileIds)) {
    actions.push({ kind: GameActionKind.Ankan, tileIds });
  }
  for (const tileId of getKakanTileIdsForExistingPonMelds(player.concealedTileIds, player.melds)) {
    actions.push({ kind: GameActionKind.Kakan, tileId });
  }
  return actions;
}

function getLegalTsumoAction(
  state: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): TileGameAction[] {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== originalSeat) {
    return [];
  }
  const player = state.players[originalSeat];
  if (!isPlayerAgariOnTsumo(state, player.originalSeat, ruleset)) {
    return [];
  }
  return [{ kind: GameActionKind.Tsumo }];
}

export function getLegalDrawDiscardActions(
  state: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): TileGameAction[] {
  const discardActions = getLegalDiscardActions(state, originalSeat);
  if (discardActions.length > 0) {
    return [
      ...getLegalTsumoAction(state, originalSeat, ruleset),
      ...discardActions,
      ...getLegalRiichiActions(state, originalSeat, ruleset),
      ...getLegalSelfKanActions(state, originalSeat),
    ];
  }
  return getLegalClaimWindowActions(state, originalSeat, ruleset);
}

export function getDealerOriginalSeat(record: MatchRecord): OriginalSeat {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyoku log missing deal');
  }
  return deal.dealerOriginalSeat;
}

export { drawForSeat };
