import type { RiichiRulesetPolicy } from '../ruleset-policy.js';
import { DiscardSource, GameActionKind } from '@paifu/game-protocol';
import {
  canOfferTedashiDiscard,
  canOfferTsumogiriDiscard,
  removeDiscardedTile,
  validateDiscardSource,
} from '../discard-source-validation.js';
import { pondDiscard } from '../discard-pond.js';
import type { PlayerAction, LegalAction, HandEndSummary } from '../actions.js';
import type { KyokuState, TurnPhase } from '../kyoku-state.js';
import type { PlayerState } from '../player-state.js';
import { roundWindSeat } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import { nextSeat, relativeSeat } from '../seat.js';
import { buildStandardWall, drawFromWall, injectRedFives, shuffleWall, sortHand } from '../wall.js';
import { tileMatchesNormalized, waitingTiles } from '../hand-analysis.js';
import { isLegalWin } from '../scoring/legal-win.js';
import { compareTiles, normalizeTile, type TileCode } from '../tiles.js';
import type { Meld } from '../meld.js';

export interface MatchContext {
  ruleset: RiichiRulesetPolicy;
  scores: [number, number, number, number];
  round: number;
  honba: number;
  riichiSticks: number;
  seed: string;
}

export function createInitialKyoku(context: MatchContext): KyokuState {
  const random = context.ruleset.createSeededRandom(context.seed);
  let wall = injectRedFives(buildStandardWall(), context.ruleset.redFiveTiles);
  wall = shuffleWall(wall, random);

  const dealerSeat = roundWindSeat(context.round);
  const players = createPlayers(context, dealerSeat);

  const { drawn: deadWall, remaining: liveWall } = drawFromWall(wall, 14);
  const doraIndicators = [deadWall[4]];
  const uraIndicators = [deadWall[5]];

  for (let seat = 0; seat < 4; seat++) {
    const count = seat === dealerSeat ? 14 : 13;
    const draw = drawFromWall(liveWall, count);
    liveWall.length = 0;
    liveWall.push(...draw.remaining);
    players[seat as SeatIndex].concealed = sortHand(draw.drawn);
  }

  const state: KyokuState = {
    round: context.round,
    honba: context.honba,
    riichiSticks: context.riichiSticks,
    dealerSeat,
    players,
    wall: liveWall,
    deadWall,
    doraIndicators,
    uraIndicators,
    turnSeat: dealerSeat,
    phase: dealerSeat === roundWindSeat(context.round) ? 'discard' : 'draw',
    lastDiscard: null,
    claimPasses: new Set(),
    pendingClaims: [],
    handEnd: null,
  };

  if (state.phase === 'discard') {
    // Dealer already has 14; skip draw.
  }
  return state;
}

function createPlayers(context: MatchContext, dealerSeat: SeatIndex): KyokuState['players'] {
  const ids = ['p0', 'p1', 'p2', 'p3'];
  const names = ['East', 'South', 'West', 'North'];
  return [
    makeEmptyPlayer(0, ids[0]!, names[0]!, context.scores[0]),
    makeEmptyPlayer(1, ids[1]!, names[1]!, context.scores[1]),
    makeEmptyPlayer(2, ids[2]!, names[2]!, context.scores[2]),
    makeEmptyPlayer(3, ids[3]!, names[3]!, context.scores[3]),
  ];
}

function makeEmptyPlayer(
  seat: SeatIndex,
  playerId: string,
  displayName: string,
  score: number,
): PlayerState {
  return {
    seat,
    playerId,
    displayName,
    score,
    concealed: [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichi: false,
    riichiDeclaredThisTurn: false,
    ippatsu: false,
    menzen: true,
  };
}

export function applyPlayerAction(
  state: KyokuState,
  seat: SeatIndex,
  action: PlayerAction,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  if (state.phase === 'ended') return { state, error: 'hand already ended' };

  const validation = ruleset.validateAction?.(state, seat, action);
  if (validation) return { state, error: validation };

  const legal = getLegalActions(state, seat, ruleset);
  if (!legal.some((a) => actionsEqual(a, action))) {
    return { state, error: 'illegal action' };
  }

  const next = cloneState(state);

  switch (action.kind) {
    case GameActionKind.Discard:
      return discardTile(next, seat, action.tile, action.source, ruleset);
    case GameActionKind.Riichi:
      return declareRiichi(next, seat, action.tile, action.source, ruleset);
    case GameActionKind.Tsumo:
      return resolveTsumo(next, seat, ruleset);
    case GameActionKind.Ron:
      return resolveRon(next, seat, ruleset);
    case GameActionKind.Pass:
      return resolvePass(next, seat, ruleset);
    case GameActionKind.Pon:
      return claimPon(next, seat);
    case GameActionKind.Chi:
      return claimChi(next, seat, action.tiles);
    case GameActionKind.Ankan:
      return claimAnkan(next, seat, action.tile);
    case GameActionKind.Daiminkan:
      return claimDaiminkan(next, seat);
    case GameActionKind.Kakan:
      return claimKakan(next, seat, action.tile);
    default:
      return { state, error: 'unknown action' };
  }
}

export function getLegalActions(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRulesetPolicy,
): LegalAction[] {
  if (state.phase === 'ended') return [];

  const actions: LegalAction[] = [];
  const player = state.players[seat];

  if (state.phase === 'discard' && state.turnSeat === seat) {
    for (const t of distinctDiscardCandidates(player)) {
      if (canOfferTsumogiriDiscard(player, t)) {
        actions.push({ kind: GameActionKind.Discard, tile: t, source: DiscardSource.Tsumogiri });
      }
      if (canOfferTedashiDiscard(player, t)) {
        actions.push({ kind: GameActionKind.Discard, tile: t, source: DiscardSource.Tedashi });
      }
      if (
        player.menzen &&
        !player.riichi &&
        player.score >= 1000 &&
        isTenpaiAfterDiscard(player, t)
      ) {
        if (canOfferTsumogiriDiscard(player, t)) {
          actions.push({ kind: GameActionKind.Riichi, tile: t, source: DiscardSource.Tsumogiri });
        }
        if (canOfferTedashiDiscard(player, t)) {
          actions.push({ kind: GameActionKind.Riichi, tile: t, source: DiscardSource.Tedashi });
        }
      }
    }
    if (player.concealed.length % 3 === 2) {
      const winTile = player.concealed[player.concealed.length - 1]!;
      if (isLegalWin(state, seat, true, winTile, ruleset.scoringRules())) {
        actions.push({ kind: GameActionKind.Tsumo });
      }
    }
  }

  if (state.phase === 'claim_window' && state.lastDiscard && state.lastDiscard.seat !== seat) {
    const called = state.lastDiscard.tile;
    if (isLegalWin(state, seat, false, called, ruleset.scoringRules())) {
      actions.push({ kind: GameActionKind.Ron });
    }
    if (canPon(player, called)) actions.push({ kind: GameActionKind.Pon });
    if (canDaiminkan(player, called)) actions.push({ kind: GameActionKind.Daiminkan });
    if (relativeSeat(seat, state.lastDiscard.seat) === 1 && canChi(player, called)) {
      const chis = chiOptions(player, called);
      for (const tiles of chis) actions.push({ kind: GameActionKind.Chi, tiles });
    }
    actions.push({ kind: GameActionKind.Pass });
  }

  if (state.phase === 'discard' && state.turnSeat === seat && !player.riichi) {
    for (const t of ankanCandidates(player)) actions.push({ kind: GameActionKind.Ankan, tile: t });
    for (const t of kakanCandidates(player)) actions.push({ kind: GameActionKind.Kakan, tile: t });
  }

  return ruleset.refineLegalActions(state, seat, actions);
}

function distinctDiscardCandidates(player: PlayerState): TileCode[] {
  const seen = new Set<number>();
  const out: TileCode[] = [];
  for (const t of player.concealed) {
    const n = normalizeTile(t);
    if (seen.has(n)) continue;
    seen.add(n);
    out.push(t);
  }
  return out.sort(compareTiles);
}

function isTenpaiAfterDiscard(player: PlayerState, discard: TileCode): boolean {
  const remaining = player.concealed.filter((t) => t !== discard);
  if (remaining.length % 3 !== 1) return false;
  return waitingTiles(remaining, player.melds.length).length > 0;
}

function discardTile(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
  source: DiscardSource,
  _ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const validation = validateDiscardSource(player, tile, source);
  if (validation) return { state, error: validation };

  removeDiscardedTile(player, tile, source);
  player.discards.push(pondDiscard(tile, source === DiscardSource.Tsumogiri));
  player.lastDrawnTile = null;
  state.lastDiscard = { tile, seat };
  state.turnSeat = null;
  state.phase = 'claim_window';
  state.claimPasses = new Set();
  state.pendingClaims = [];
  player.riichiDeclaredThisTurn = false;
  if (player.riichi && player.ippatsu) player.ippatsu = false;
  return { state };
}

function declareRiichi(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
  source: DiscardSource,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  if (player.score < 1000) return { state, error: 'not enough points for riichi' };
  player.score -= 1000;
  state.riichiSticks += 1;
  player.riichi = true;
  player.ippatsu = true;
  return discardTile(state, seat, tile, source, ruleset);
}

function resolveTsumo(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const winningTile = player.concealed[player.concealed.length - 1]!;
  const summary = ruleset.scoreWin(state, seat, 'tsumo', null, winningTile);
  return endHand(state, summary);
}

function resolveRon(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  if (!state.lastDiscard) return { state, error: 'no discard to ron' };
  const loser = state.lastDiscard.seat;
  const summary = ruleset.scoreWin(state, seat, 'ron', loser, state.lastDiscard.tile);
  return endHand(state, summary);
}

function resolvePass(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  state.claimPasses.add(seat);
  if (state.claimPasses.size >= 3) {
    const nextSeat = nextSeatFromDiscard(state.lastDiscard!.seat);
    state.turnSeat = nextSeat;
    state.phase = 'draw';
    state.lastDiscard = null;
    state.claimPasses = new Set();
    return drawForCurrent(state, ruleset);
  }
  return { state };
}

function drawForCurrent(
  state: KyokuState,
  ruleset: RiichiRulesetPolicy,
): { state: KyokuState; error?: string } {
  if (state.wall.length === 0) {
    return endHand(state, ruleset.scoreExhaustiveDraw(state));
  }
  const seat = state.turnSeat!;
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const drawn = draw.drawn[0]!;
  const drawnPlayer = state.players[seat];
  drawnPlayer.concealed.push(drawn);
  sortHand(drawnPlayer.concealed);
  drawnPlayer.lastDrawnTile = drawn;
  state.phase = 'discard';
  return { state };
}

function endHand(
  state: KyokuState,
  summary: HandEndSummary,
): { state: KyokuState; error?: string } {
  for (let i = 0; i < 4; i++) {
    state.players[i as SeatIndex].score += summary.scoreDeltas[i];
  }
  state.handEnd = summary;
  state.phase = 'ended';
  return { state };
}

function nextSeatFromDiscard(from: SeatIndex): SeatIndex {
  return nextSeat(from);
}

function canPon(player: PlayerState, called: TileCode): boolean {
  const n = normalizeTile(called);
  let count = 0;
  for (const t of player.concealed) if (normalizeTile(t) === n) count++;
  return count >= 2;
}

function canDaiminkan(player: PlayerState, called: TileCode): boolean {
  const n = normalizeTile(called);
  let count = 0;
  for (const t of player.concealed) if (normalizeTile(t) === n) count++;
  return count === 3;
}

function canChi(player: PlayerState, called: TileCode): boolean {
  return chiOptions(player, called).length > 0;
}

function chiOptions(player: PlayerState, called: TileCode): [TileCode, TileCode][] {
  const n = normalizeTile(called);
  if (n >= 41) return [];
  const options: [TileCode, TileCode][] = [];
  const suits = [
    player.concealed.filter((t) => Math.floor(normalizeTile(t) / 10) === Math.floor(n / 10)),
  ][0]!;
  const ranks = new Set(suits.map((t) => normalizeTile(t) % 10));
  const base = Math.floor(n / 10) * 10;
  const r = n % 10;
  const tryPair = (a: number, b: number) => {
    const codes = findTwoTiles(player, base + a, base + b);
    if (codes) options.push(codes);
  };
  if (r >= 3) tryPair(r - 2, r - 1);
  if (r >= 2 && r <= 8) tryPair(r - 1, r + 1);
  if (r <= 7) tryPair(r + 1, r + 2);
  return options;
}

function findTwoTiles(
  player: PlayerState,
  rankA: number,
  rankB: number,
): [TileCode, TileCode] | null {
  const a = player.concealed.find((t) => normalizeTile(t) === rankA);
  const b = player.concealed.find((t) => normalizeTile(t) === rankB && t !== a);
  if (a === undefined || b === undefined) return null;
  return [a, b];
}

function claimPon(state: KyokuState, seat: SeatIndex): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const player = state.players[seat];
  const n = normalizeTile(called);
  const fromHand = player.concealed.filter((t) => normalizeTile(t) === n).slice(0, 2);
  removeTiles(player, fromHand);
  const meld: Meld = {
    kind: 'pon',
    tiles: sortHand([called, ...fromHand]),
    calledTile: called,
    fromSeat: state.lastDiscard!.seat,
  };
  player.melds.push(meld);
  player.menzen = false;
  clearCalledDiscard(state, state.lastDiscard!.seat);
  player.lastDrawnTile = null;
  state.turnSeat = seat;
  state.phase = 'discard';
  state.lastDiscard = null;
  state.claimPasses = new Set();
  return { state };
}

function claimChi(
  state: KyokuState,
  seat: SeatIndex,
  tiles: readonly [TileCode, TileCode],
): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  removeTiles(state.players[seat], [...tiles]);
  const meld: Meld = {
    kind: 'chi',
    tiles: sortHand([called, tiles[0], tiles[1]]),
    calledTile: called,
    fromSeat: state.lastDiscard!.seat,
  };
  state.players[seat].melds.push(meld);
  state.players[seat].menzen = false;
  clearCalledDiscard(state, state.lastDiscard!.seat);
  state.players[seat].lastDrawnTile = null;
  state.turnSeat = seat;
  state.phase = 'discard';
  state.lastDiscard = null;
  return { state };
}

function claimDaiminkan(state: KyokuState, seat: SeatIndex): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const player = state.players[seat];
  const n = normalizeTile(called);
  const fromHand = player.concealed.filter((t) => normalizeTile(t) === n);
  removeTiles(player, fromHand);
  const meld: Meld = {
    kind: 'daiminkan',
    tiles: sortHand([called, ...fromHand]),
    calledTile: called,
    fromSeat: state.lastDiscard!.seat,
  };
  player.melds.push(meld);
  player.menzen = false;
  clearCalledDiscard(state, state.lastDiscard!.seat);
  revealKanDora(state);
  player.lastDrawnTile = null;
  state.turnSeat = seat;
  state.phase = 'discard';
  state.lastDiscard = null;
  return { state };
}

function ankanCandidates(player: PlayerState): TileCode[] {
  const counts = new Map<number, TileCode>();
  for (const t of player.concealed) {
    const n = normalizeTile(t);
    counts.set(n, t);
  }
  const out: TileCode[] = [];
  for (const [n, repr] of counts) {
    const c = player.concealed.filter((t) => normalizeTile(t) === n).length;
    if (c === 4) out.push(repr);
  }
  return out;
}

function kakanCandidates(player: PlayerState): TileCode[] {
  const out: TileCode[] = [];
  for (const meld of player.melds) {
    if (meld.kind !== 'pon') continue;
    const n = normalizeTile(meld.tiles[0]!);
    const extra = player.concealed.find((t) => normalizeTile(t) === n);
    if (extra !== undefined) out.push(extra);
  }
  return out;
}

function claimAnkan(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const n = normalizeTile(tile);
  const four = player.concealed.filter((t) => normalizeTile(t) === n);
  if (four.length < 4) return { state, error: 'invalid ankan' };
  removeTiles(player, four);
  player.melds.push({ kind: 'ankan', tiles: sortHand(four) });
  revealKanDora(state);
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const rinshan = draw.drawn[0]!;
  player.concealed.push(rinshan);
  sortHand(player.concealed);
  player.lastDrawnTile = rinshan;
  state.turnSeat = seat;
  state.phase = 'discard';
  return { state };
}

function claimKakan(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const ponIndex = player.melds.findIndex(
    (m) => m.kind === 'pon' && tileMatchesNormalized(m.tiles[0]!, tile),
  );
  if (ponIndex < 0) return { state, error: 'no pon to upgrade' };
  removeTiles(player, [tile]);
  const pon = player.melds[ponIndex]!;
  player.melds[ponIndex] = {
    kind: 'kakan',
    tiles: sortHand([...pon.tiles, tile]),
    calledTile: pon.calledTile,
    fromSeat: pon.fromSeat,
  };
  revealKanDora(state);
  state.phase = 'claim_window';
  state.lastDiscard = { tile, seat };
  state.claimPasses = new Set();
  return { state };
}

function revealKanDora(state: KyokuState): void {
  const index = state.doraIndicators.length * 2 + 4;
  if (index < state.deadWall.length) {
    state.doraIndicators.push(state.deadWall[index]!);
  }
}

function clearCalledDiscard(state: KyokuState, seat: SeatIndex): void {
  const player = state.players[seat];
  const last = player.discards.pop();
  if (last !== undefined) {
    // Mark as called visually on client; server removes from pond.
  }
}

function removeTiles(player: PlayerState, tiles: readonly TileCode[]): void {
  for (const t of tiles) {
    const i = player.concealed.indexOf(t);
    if (i >= 0) player.concealed.splice(i, 1);
  }
}

function clonePlayer(player: PlayerState): PlayerState {
  return {
    ...player,
    concealed: player.concealed.slice(),
    melds: player.melds.map((m) => ({ ...m, tiles: [...m.tiles] })),
    discards: player.discards.slice(),
  };
}

function cloneState(state: KyokuState): KyokuState {
  return {
    ...state,
    players: [
      clonePlayer(state.players[0]),
      clonePlayer(state.players[1]),
      clonePlayer(state.players[2]),
      clonePlayer(state.players[3]),
    ],
    wall: state.wall.slice(),
    deadWall: state.deadWall.slice(),
    doraIndicators: state.doraIndicators.slice(),
    uraIndicators: state.uraIndicators.slice(),
    claimPasses: new Set(state.claimPasses),
    pendingClaims: state.pendingClaims.slice(),
  };
}

function actionsEqual(a: PlayerAction, b: PlayerAction): boolean {
  if (a.kind !== b.kind) return false;
  switch (a.kind) {
    case GameActionKind.Discard:
      return b.kind === GameActionKind.Discard && a.tile === b.tile && a.source === b.source;
    case GameActionKind.Riichi:
      return b.kind === GameActionKind.Riichi && a.tile === b.tile && a.source === b.source;
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return (
        (b.kind === GameActionKind.Ankan || b.kind === GameActionKind.Kakan) &&
        a.kind === b.kind &&
        a.tile === b.tile
      );
    case GameActionKind.Chi:
      return (
        b.kind === GameActionKind.Chi && a.tiles[0] === b.tiles[0] && a.tiles[1] === b.tiles[1]
      );
    default:
      return true;
  }
}

export function bindPlayerIds(
  state: KyokuState,
  bindings: readonly ({ seat: SeatIndex; playerId: string; displayName: string } | null)[],
): KyokuState {
  const next = cloneState(state);
  for (const b of bindings) {
    if (!b) continue;
    next.players[b.seat].playerId = b.playerId;
    next.players[b.seat].displayName = b.displayName;
  }
  return next;
}
