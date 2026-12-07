import { DiscardSource, GameActionKind, HandEndKind, KyokuTurnPhase } from '@paifu/game-protocol';
import {
  defaultChiitoitsuMode,
  drawFromWall,
  latestDealEvent,
  nextSeat,
  originalSeatToSeatIndex,
  gameActionFromWire,
  removeDiscardedTile,
  sortHand,
  type DealKyokuEvent,
  type KyokuState,
  KyokuEventKind,
  type MatchRecord,
  type PlayerState,
  type MatchRuleset,
  type SeatIndex,
  type TileGameAction,
  type TileId,
} from '@paifu/riichi-core';

function emptyPlayer(seat: SeatIndex, score: number): PlayerState {
  return {
    seat,
    playerId: '',
    displayName: '',
    score,
    concealed: [],
    melds: [],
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
  const dealerSeat = 0 as SeatIndex;
  const players = [0, 1, 2, 3].map((seat) =>
    emptyPlayer(seat as SeatIndex, ruleset.startingScore),
  ) as [PlayerState, PlayerState, PlayerState, PlayerState];

  for (const [original, tiles] of Object.entries(deal.concealed)) {
    if (!tiles) continue;
    const seat = originalSeatToSeatIndex(
      original as import('@paifu/riichi-core').OriginalSeat,
      deal.dealerOriginalSeat,
    );
    players[seat].concealed = [...tiles];
    if (seat === dealerSeat && tiles.length === 14) {
      players[seat].lastDrawnTile = tiles[tiles.length - 1] ?? null;
    }
  }

  return {
    tileCatalog: catalog,
    chiitoitsuMode: defaultChiitoitsuMode(),
    round: deal.roundIndex,
    honba: deal.honba,
    riichiSticks: deal.riichiSticks,
    dealerSeat,
    players,
    wall: [...deal.wall],
    deadWall: [],
    doraIndicators: [],
    uraIndicators: [],
    turnSeat: dealerSeat,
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
  state.turnSeat = null;
}

function drawForSeat(state: KyokuState, seat: SeatIndex): boolean {
  if (state.wall.length === 0) {
    endExhaustive(state);
    return false;
  }
  const catalog = state.tileCatalog;
  const drawn = drawFromWall(state.wall, 1);
  state.wall = drawn.remaining;
  const tile = drawn.drawn[0]!;
  const player = state.players[seat];
  player.concealed = sortHand(catalog, [...player.concealed, tile]);
  player.lastDrawnTile = tile;
  state.turnSeat = seat;
  state.phase = KyokuTurnPhase.Discard;
  return true;
}

function applyDiscard(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileId,
  source: DiscardSource,
): void {
  const player = state.players[seat];
  removeDiscardedTile(player, tile, source);
  player.discards.push({ tile, tsumogiri: source === DiscardSource.Tsumogiri });
  player.lastDrawnTile = null;
  state.lastDiscard = { tile, seat };
  state.phase = KyokuTurnPhase.Draw;
  const next = nextSeat(seat);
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
      const seat = originalSeatToSeatIndex(event.seat, deal.dealerOriginalSeat);
      const decoded = gameActionFromWire(state.tileCatalog, event.action);
      if (decoded.kind !== GameActionKind.Discard) {
        throw new Error(`draw-discard demo only supports discard, got ${decoded.kind}`);
      }
      applyDiscard(state, seat, decoded.tile, decoded.source);
      if (state.phase === KyokuTurnPhase.Ended) break;
    }
    if (event.kind === KyokuEventKind.HandEnd) {
      state.phase = KyokuTurnPhase.Ended;
    }
  }

  return state;
}

export function legalDiscardActions(state: KyokuState, seat: SeatIndex): TileGameAction[] {
  if (state.phase !== KyokuTurnPhase.Discard || state.turnSeat !== seat) return [];
  const player = state.players[seat];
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
