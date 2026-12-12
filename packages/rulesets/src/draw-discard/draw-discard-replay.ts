import { DiscardSource, GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  drawFromWall,
  latestDealEvent,
  nextOriginalSeat,
  OriginalSeat,
  gameActionFromWire,
  kyokuStateSharedFields,
  LatestDiscardOrCallLocationKind,
  removeDiscardedTile,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  KyokuEventKind,
  type LatestDiscardOrCallLocation,
  type MatchRecord,
  type PlayerState,
  type MatchRuleset,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';
import {
  applyClaimWindowCall,
  legalClaimWindowActions,
  openClaimWindowAfterDiscard,
  getStateAfterResolvingClaimWindowIfReady,
} from './draw-discard-claim-replay.js';

function emptyPlayer(originalSeat: OriginalSeat, score: number): PlayerState {
  return {
    originalSeat,
    playerId: '',
    displayName: '',
    score,
    concealed: [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    isRiichi: false,
    isOpenRiichi: false,
    isRiichiDeclaredThisTurn: false,
    isIppatsu: false,
    isMenzen: true,
  };
}

function stateFromDeal(deal: DealKyokuEvent, ruleset: MatchRuleset): KyokuState {
  const catalog = ruleset.tileset.catalog;
  const dealerOriginalSeat = deal.dealerOriginalSeat;
  const players = createKyokuPlayers((originalSeat) =>
    emptyPlayer(originalSeat, ruleset.startingScore),
  );

  for (const originalSeat of [
    OriginalSeat.East,
    OriginalSeat.South,
    OriginalSeat.West,
    OriginalSeat.North,
  ]) {
    const tiles = deal.concealed[originalSeat];
    if (!tiles) continue;
    players[originalSeat].concealed = [...tiles];
    if (originalSeat === dealerOriginalSeat && tiles.length === ruleset.normalHandSize) {
      players[originalSeat].lastDrawnTile = tiles[tiles.length - 1] ?? null;
    }
  }

  return {
    tileCatalog: catalog,
    chiitoitsuMode: defaultChiitoitsuMode(),
    round: deal.roundIndex,
    honba: deal.honba,
    riichiSticks: deal.riichiSticks,
    dealerOriginalSeat,
    diceRoll: deal.diceRoll,
    wallBreak: deal.wallBreak,
    players,
    wall: [...deal.wall],
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: dealerOriginalSeat,
    latestDiscardOrCall: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
  };
}

function endExhaustive(state: KyokuState): KyokuState {
  return {
    ...kyokuStateSharedFields(state),
    phase: KyokuTurnPhase.Ended,
    handEnd: {
      kind: HandEndKind.Ryuukyoku,
      scoreDeltas: [0, 0, 0, 0],
      tenpaiSeats: [],
    },
  };
}

function drawForSeat(
  state: KyokuState,
  originalSeat: OriginalSeat,
  latestDiscardOrCall: LatestDiscardOrCallLocation | null,
): KyokuState {
  if (state.wall.length === 0) {
    return endExhaustive(state);
  }
  const catalog = state.tileCatalog;
  const drawn = drawFromWall(state.wall, 1);
  const tile = drawn.drawn[0]!;
  const player = state.players[originalSeat];
  player.concealed = sortHand(catalog, player.concealed, tile);
  player.lastDrawnTile = tile;
  return {
    ...kyokuStateSharedFields(state),
    wall: drawn.remaining,
    phase: KyokuTurnPhase.Discard,
    turnOriginalSeat: originalSeat,
    latestDiscardOrCall,
  };
}

function applyDiscard(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tile: TileId,
  source: DiscardSource,
  ruleset: MatchRuleset,
): KyokuState {
  if (state.phase !== KyokuTurnPhase.Discard) {
    throw new Error('discard outside discard phase');
  }
  const player = state.players[originalSeat];
  removeDiscardedTile(player, tile, source);
  player.concealed = sortHand(state.tileCatalog, player.concealed);
  player.discards.push({ tileId: tile, isTsumogiri: source === DiscardSource.Tsumogiri });
  player.lastDrawnTile = null;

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
    return drawForSeat(afterDiscard, nextOriginalSeat(originalSeat), latestDiscardOrCall);
  }

  return openClaimWindowAfterDiscard(state, originalSeat, tile);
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
  if (
    action.kind === GameActionKind.Pass ||
    action.kind === GameActionKind.Pon ||
    action.kind === GameActionKind.Chi
  ) {
    const afterCall = applyClaimWindowCall(state, originalSeat, action, ruleset);
    return getStateAfterResolvingClaimWindowIfReady(afterCall, ruleset, drawForSeat);
  }
  throw new Error(`unsupported action ${action.kind as string}`);
}

export function replayDrawDiscardKyoku(record: MatchRecord, ruleset: MatchRuleset): KyokuState {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyoku log missing deal');
  }
  let state = stateFromDeal(deal, ruleset);

  for (const event of record.kyokuLog) {
    if (event.kind === KyokuEventKind.PlayerAction) {
      const decoded = gameActionFromWire(state.tileCatalog, event.action);
      state = applyPlayerActionToState(state, event.seat, decoded, ruleset);
      if (state.phase === KyokuTurnPhase.Ended) break;
    }
    if (event.kind === KyokuEventKind.HandEnd) {
      state = {
        ...kyokuStateSharedFields(state),
        phase: KyokuTurnPhase.Ended,
        handEnd: {
          kind: HandEndKind.Ryuukyoku,
          scoreDeltas: [0, 0, 0, 0],
          tenpaiSeats: [],
        },
      };
    }
  }

  return state;
}

export function legalDiscardActions(
  state: KyokuState,
  originalSeat: OriginalSeat,
): TileGameAction[] {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnOriginalSeat !== originalSeat) return [];
  const player = state.players[originalSeat];
  const actions: TileGameAction[] = [];
  const seen = new Set<TileId>();
  for (const tile of player.concealed) {
    if (seen.has(tile)) continue;
    seen.add(tile);
    const source =
      player.lastDrawnTile !== null && tile === player.lastDrawnTile
        ? DiscardSource.Tsumogiri
        : DiscardSource.Tedashi;
    actions.push({ kind: GameActionKind.Discard, tileId: tile, source });
  }
  return actions;
}

export function legalDrawDiscardActions(
  state: KyokuState,
  originalSeat: OriginalSeat,
  ruleset: MatchRuleset,
): TileGameAction[] {
  const discardActions = legalDiscardActions(state, originalSeat);
  if (discardActions.length > 0) {
    return discardActions;
  }
  return legalClaimWindowActions(state, originalSeat, ruleset);
}

export function getDealerOriginalSeat(record: MatchRecord): OriginalSeat {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyoku log missing deal');
  }
  return deal.dealerOriginalSeat;
}

export { drawForSeat };
