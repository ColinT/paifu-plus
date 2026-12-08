import { DiscardSource, GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  createKyokuPlayers,
  defaultChiitoitsuMode,
  drawFromWall,
  latestDealEvent,
  nextOriginalSeat,
  OriginalSeat,
  gameActionFromWire,
  removeDiscardedTile,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  KyokuEventKind,
  type MatchRecord,
  type PlayerState,
  type MatchRuleset,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';

function emptyPlayer(originalSeat: OriginalSeat, score: number): PlayerState {
  return {
    originalSeat,
    playerId: '',
    displayName: '',
    score,
    concealed: [],
    discards: [],
    lastDrawnTile: null,
    riichi: false,
    openRiichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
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
    if (originalSeat === dealerOriginalSeat && tiles.length === 14) {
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
    players,
    wall: [...deal.wall],
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    turnOriginalSeat: dealerOriginalSeat,
    phase: KyokuTurnPhase.Discard,
    lastDiscard: null,
    claimPasses: new Set(),
    claimWindowCalls: new Map(),
    pendingClaims: [],
    handEnd: null,
    exhaustiveDraw: null,
  };
}

function endExhaustive(state: KyokuState): void {
  state.handEnd = {
    kind: HandEndKind.Ryuukyoku,
    scoreDeltas: [0, 0, 0, 0],
    tenpaiSeats: [],
  };
  state.phase = KyokuTurnPhase.Ended;
  state.turnOriginalSeat = null;
}

function drawForSeat(state: KyokuState, originalSeat: OriginalSeat): boolean {
  if (state.wall.length === 0) {
    endExhaustive(state);
    return false;
  }
  const catalog = state.tileCatalog;
  const drawn = drawFromWall(state.wall, 1);
  state.wall = drawn.remaining;
  const tile = drawn.drawn[0]!;
  const player = state.players[originalSeat];
  player.concealed = sortHand(catalog, [...player.concealed, tile]);
  player.lastDrawnTile = tile;
  state.turnOriginalSeat = originalSeat;
  state.phase = KyokuTurnPhase.Discard;
  return true;
}

function applyDiscard(
  state: KyokuState,
  originalSeat: OriginalSeat,
  tile: TileId,
  source: DiscardSource,
): void {
  const player = state.players[originalSeat];
  removeDiscardedTile(player, tile, source);
  player.discards.push({ tile, tsumogiri: source === DiscardSource.Tsumogiri });
  player.lastDrawnTile = null;
  state.lastDiscard = { tile, seat: originalSeat };
  state.phase = KyokuTurnPhase.Draw;
  const next = nextOriginalSeat(originalSeat);
  if (!drawForSeat(state, next)) return;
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
      if (decoded.kind !== GameActionKind.Discard) {
        throw new Error(`draw-discard demo only supports discard, got ${decoded.kind}`);
      }
      applyDiscard(state, event.seat, decoded.tile, decoded.source);
      if (state.phase === KyokuTurnPhase.Ended) break;
    }
    if (event.kind === KyokuEventKind.HandEnd) {
      state.phase = KyokuTurnPhase.Ended;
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
    actions.push({ kind: GameActionKind.Discard, tile, source });
  }
  return actions;
}

export function getDealerOriginalSeat(record: MatchRecord): OriginalSeat {
  const deal = latestDealEvent(record.kyokuLog);
  if (!deal) {
    throw new Error('kyoku log missing deal');
  }
  return deal.dealerOriginalSeat;
}
