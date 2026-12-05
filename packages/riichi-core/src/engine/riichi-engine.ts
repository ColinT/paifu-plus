import type { RiichiRuleset } from '../riichi-ruleset.js';
import { seededRandom } from '../seeded-random.js';
import { scoreHandEnd } from './hand-end.js';
import { validatePlayerAction } from './validate-player-action.js';
import {
  DiscardSource,
  GameActionKind,
  HandEndKind,
  KyokuTurnPhase,
  MeldKind,
} from '@paifu/game-protocol';
import {
  canOfferTedashiDiscard,
  canOfferTsumogiriDiscard,
  removeDiscardedTile,
  validateDiscardSource,
} from '../discard-source-validation.js';
import { pondDiscard } from '../discard-pond.js';
import type { PlayerAction, LegalAction, HandEndSummary } from '../actions.js';
import type { KyokuState } from '../kyoku-state.js';
import type { PlayerState } from '../player-state.js';
import { roundWindSeat } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import { nextSeat, relativeSeat } from '../seat.js';
import { buildRiichiTileset, drawFromWall, shuffleWall, sortHand } from '../wall.js';
import { tileMatchesNormalized, waitingTiles } from '../hand-analysis.js';
import { isLegalWin } from '../scoring/legal-win.js';
import { compareTiles, normalizeTile, type TileCode } from '../tiles.js';
import type { DeclaredMeld } from '../meld.js';
import {
  applyExhaustiveDrawDeclaration,
  enterExhaustiveDrawDeclarationPhase,
} from './exhaustive-draw.js';

export interface MatchContext {
  ruleset: RiichiRuleset;
  scores: [number, number, number, number];
  round: number;
  honba: number;
  riichiSticks: number;
  seed: string;
}

export function createInitialKyoku(context: MatchContext): KyokuState {
  const wall = shuffleWall(
    buildRiichiTileset(context.ruleset.redFiveTiles),
    seededRandom(context.seed),
  );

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
    phase:
      dealerSeat === roundWindSeat(context.round) ? KyokuTurnPhase.Discard : KyokuTurnPhase.Draw,
    lastDiscard: null,
    claimPasses: new Set(),
    pendingClaims: [],
    handEnd: null,
    exhaustiveDraw: null,
  };

  if (state.phase === KyokuTurnPhase.Discard) {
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
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  if (state.phase === KyokuTurnPhase.Ended) return { state, error: 'hand already ended' };

  const validation = validatePlayerAction(ruleset, state, seat, action);
  if (validation) return { state, error: validation };

  const legal = getLegalActions(state, seat, ruleset);
  if (!legal.some((candidate) => actionsEqual(candidate, action))) {
    return { state, error: 'illegal action' };
  }

  const next = cloneState(state);

  switch (action.kind) {
    case GameActionKind.Discard:
      return discardTile(next, seat, action.tile, action.source, ruleset);
    case GameActionKind.Riichi:
      return declareRiichi(next, seat, action.tile, action.source, ruleset);
    case GameActionKind.Tsumo:
      return winByTsumo(next, seat, ruleset);
    case GameActionKind.Ron:
      return winByRon(next, seat, ruleset);
    case GameActionKind.Pass:
      return passClaimWindow(next, seat, ruleset);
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
    case GameActionKind.DeclareTenpai:
      return applyExhaustiveDrawDeclaration(next, seat, true, ruleset);
    case GameActionKind.DeclareNoten:
      return applyExhaustiveDrawDeclaration(next, seat, false, ruleset);
    default:
      return { state, error: 'unknown action' };
  }
}

export function getLegalActions(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): LegalAction[] {
  if (state.phase === KyokuTurnPhase.Ended) return [];

  const actions: LegalAction[] = [];
  if (state.phase === KyokuTurnPhase.ExhaustiveDraw && state.turnSeat === seat) {
    actions.push({ kind: GameActionKind.DeclareTenpai }, { kind: GameActionKind.DeclareNoten });
    return actions;
  }
  if (state.phase === KyokuTurnPhase.ExhaustiveDraw) return [];

  const player = state.players[seat];

  if (state.phase === KyokuTurnPhase.Discard && state.turnSeat === seat) {
    for (const candidateTile of distinctDiscardCandidates(player)) {
      if (canOfferTsumogiriDiscard(player, candidateTile)) {
        actions.push({
          kind: GameActionKind.Discard,
          tile: candidateTile,
          source: DiscardSource.Tsumogiri,
        });
      }
      if (canOfferTedashiDiscard(player, candidateTile)) {
        actions.push({
          kind: GameActionKind.Discard,
          tile: candidateTile,
          source: DiscardSource.Tedashi,
        });
      }
      if (
        player.menzen &&
        !player.riichi &&
        player.score >= 1000 &&
        isTenpaiAfterDiscard(player, candidateTile)
      ) {
        if (canOfferTsumogiriDiscard(player, candidateTile)) {
          actions.push({
            kind: GameActionKind.Riichi,
            tile: candidateTile,
            source: DiscardSource.Tsumogiri,
          });
        }
        if (canOfferTedashiDiscard(player, candidateTile)) {
          actions.push({
            kind: GameActionKind.Riichi,
            tile: candidateTile,
            source: DiscardSource.Tedashi,
          });
        }
      }
    }
    if (player.concealed.length % 3 === 2) {
      const winTile = player.concealed[player.concealed.length - 1]!;
      if (isLegalWin(state, seat, true, winTile, ruleset.scoring, ruleset.yakuScoring)) {
        actions.push({ kind: GameActionKind.Tsumo });
      }
    }
  }

  if (
    state.phase === KyokuTurnPhase.ClaimWindow &&
    state.lastDiscard &&
    state.lastDiscard.seat !== seat
  ) {
    const called = state.lastDiscard.tile;
    if (isLegalWin(state, seat, false, called, ruleset.scoring, ruleset.yakuScoring)) {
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

  if (state.phase === KyokuTurnPhase.Discard && state.turnSeat === seat && !player.riichi) {
    for (const candidateTile of ankanCandidates(player)) {
      actions.push({ kind: GameActionKind.Ankan, tile: candidateTile });
    }
    for (const candidateTile of kakanCandidates(player)) {
      actions.push({ kind: GameActionKind.Kakan, tile: candidateTile });
    }
  }

  return actions;
}

function distinctDiscardCandidates(player: PlayerState): TileCode[] {
  const seen = new Set<number>();
  const out: TileCode[] = [];
  for (const handTile of player.concealed) {
    const normalized = normalizeTile(handTile);
    if (seen.has(normalized)) continue;
    seen.add(normalized);
    out.push(handTile);
  }
  return out.sort(compareTiles);
}

function isTenpaiAfterDiscard(player: PlayerState, discard: TileCode): boolean {
  const remaining = player.concealed.filter((handTile) => handTile !== discard);
  if (remaining.length % 3 !== 1) return false;
  return waitingTiles(remaining, player.melds.length).length > 0;
}

function discardTile(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
  source: DiscardSource,
  _ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const validation = validateDiscardSource(player, tile, source);
  if (validation) return { state, error: validation };

  removeDiscardedTile(player, tile, source);
  player.discards.push(pondDiscard(tile, source === DiscardSource.Tsumogiri));
  player.lastDrawnTile = null;
  state.lastDiscard = { tile, seat };
  state.turnSeat = null;
  state.phase = KyokuTurnPhase.ClaimWindow;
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
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  if (player.score < 1000) return { state, error: 'not enough points for riichi' };
  player.score -= 1000;
  state.riichiSticks += 1;
  player.riichi = true;
  player.ippatsu = true;
  return discardTile(state, seat, tile, source, ruleset);
}

function winByTsumo(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const winningTile = player.concealed[player.concealed.length - 1]!;
  const summary = scoreHandEnd(ruleset, state, seat, HandEndKind.Tsumo, null, winningTile);
  return endHand(state, summary);
}

function winByRon(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  if (!state.lastDiscard) return { state, error: 'no discard to ron' };
  const loser = state.lastDiscard.seat;
  const summary = scoreHandEnd(
    ruleset,
    state,
    seat,
    HandEndKind.Ron,
    loser,
    state.lastDiscard.tile,
  );
  return endHand(state, summary);
}

function passClaimWindow(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  state.claimPasses.add(seat);
  if (state.claimPasses.size >= 3) {
    const nextSeat = nextSeatFromDiscard(state.lastDiscard!.seat);
    state.turnSeat = nextSeat;
    state.phase = KyokuTurnPhase.Draw;
    state.lastDiscard = null;
    state.claimPasses = new Set();
    return drawForCurrent(state, ruleset);
  }
  return { state };
}

function drawForCurrent(
  state: KyokuState,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  if (state.wall.length === 0) {
    return { state: enterExhaustiveDrawDeclarationPhase(state) };
  }
  const seat = state.turnSeat!;
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const drawn = draw.drawn[0]!;
  const drawnPlayer = state.players[seat];
  drawnPlayer.concealed.push(drawn);
  sortHand(drawnPlayer.concealed);
  drawnPlayer.lastDrawnTile = drawn;
  state.phase = KyokuTurnPhase.Discard;
  return { state };
}

function endHand(
  state: KyokuState,
  summary: HandEndSummary,
): { state: KyokuState; error?: string } {
  for (let seatIndex = 0; seatIndex < 4; seatIndex++) {
    state.players[seatIndex as SeatIndex].score += summary.scoreDeltas[seatIndex];
  }
  state.handEnd = summary;
  state.phase = KyokuTurnPhase.Ended;
  return { state };
}

function nextSeatFromDiscard(from: SeatIndex): SeatIndex {
  return nextSeat(from);
}

function canPon(player: PlayerState, called: TileCode): boolean {
  const normalizedCalled = normalizeTile(called);
  let matchCount = 0;
  for (const handTile of player.concealed) {
    if (normalizeTile(handTile) === normalizedCalled) matchCount++;
  }
  return matchCount >= 2;
}

function canDaiminkan(player: PlayerState, called: TileCode): boolean {
  const normalizedCalled = normalizeTile(called);
  let matchCount = 0;
  for (const handTile of player.concealed) {
    if (normalizeTile(handTile) === normalizedCalled) matchCount++;
  }
  return matchCount === 3;
}

function canChi(player: PlayerState, called: TileCode): boolean {
  return chiOptions(player, called).length > 0;
}

function chiOptions(player: PlayerState, called: TileCode): [TileCode, TileCode][] {
  const normalizedCalled = normalizeTile(called);
  if (normalizedCalled >= 41) return [];
  const options: [TileCode, TileCode][] = [];
  const base = Math.floor(normalizedCalled / 10) * 10;
  const calledRank = normalizedCalled % 10;
  const tryRankPair = (rankLeft: number, rankRight: number) => {
    const codes = findTwoTiles(player, base + rankLeft, base + rankRight);
    if (codes) options.push(codes);
  };
  if (calledRank >= 3) tryRankPair(calledRank - 2, calledRank - 1);
  if (calledRank >= 2 && calledRank <= 8) tryRankPair(calledRank - 1, calledRank + 1);
  if (calledRank <= 7) tryRankPair(calledRank + 1, calledRank + 2);
  return options;
}

function findTwoTiles(
  player: PlayerState,
  rankA: number,
  rankB: number,
): [TileCode, TileCode] | null {
  const firstTile = player.concealed.find((handTile) => normalizeTile(handTile) === rankA);
  const secondTile = player.concealed.find(
    (handTile) => normalizeTile(handTile) === rankB && handTile !== firstTile,
  );
  if (firstTile === undefined || secondTile === undefined) return null;
  return [firstTile, secondTile];
}

function claimPon(state: KyokuState, seat: SeatIndex): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const player = state.players[seat];
  const normalizedCalled = normalizeTile(called);
  const fromHand = player.concealed
    .filter((handTile) => normalizeTile(handTile) === normalizedCalled)
    .slice(0, 2);
  removeTiles(player, fromHand);
  const meld: DeclaredMeld = {
    kind: MeldKind.Pon,
    tiles: sortHand([called, ...fromHand]),
    calledTile: called,
    fromSeat: state.lastDiscard!.seat,
  };
  player.melds.push(meld);
  player.menzen = false;
  clearCalledDiscard(state, state.lastDiscard!.seat);
  player.lastDrawnTile = null;
  state.turnSeat = seat;
  state.phase = KyokuTurnPhase.Discard;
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
  const meld: DeclaredMeld = {
    kind: MeldKind.Chi,
    tiles: sortHand([called, tiles[0], tiles[1]]),
    calledTile: called,
    fromSeat: state.lastDiscard!.seat,
  };
  state.players[seat].melds.push(meld);
  state.players[seat].menzen = false;
  clearCalledDiscard(state, state.lastDiscard!.seat);
  state.players[seat].lastDrawnTile = null;
  state.turnSeat = seat;
  state.phase = KyokuTurnPhase.Discard;
  state.lastDiscard = null;
  return { state };
}

function claimDaiminkan(state: KyokuState, seat: SeatIndex): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const player = state.players[seat];
  const normalizedCalled = normalizeTile(called);
  const fromHand = player.concealed.filter(
    (handTile) => normalizeTile(handTile) === normalizedCalled,
  );
  removeTiles(player, fromHand);
  const meld: DeclaredMeld = {
    kind: MeldKind.Daiminkan,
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
  state.phase = KyokuTurnPhase.Discard;
  state.lastDiscard = null;
  return { state };
}

function ankanCandidates(player: PlayerState): TileCode[] {
  const representativeByNormalized = new Map<number, TileCode>();
  for (const handTile of player.concealed) {
    const normalized = normalizeTile(handTile);
    representativeByNormalized.set(normalized, handTile);
  }
  const out: TileCode[] = [];
  for (const [normalized, representative] of representativeByNormalized) {
    const tileCount = player.concealed.filter(
      (handTile) => normalizeTile(handTile) === normalized,
    ).length;
    if (tileCount === 4) out.push(representative);
  }
  return out;
}

function kakanCandidates(player: PlayerState): TileCode[] {
  const out: TileCode[] = [];
  for (const meld of player.melds) {
    if (meld.kind !== MeldKind.Pon) continue;
    const normalizedPon = normalizeTile(meld.tiles[0]!);
    const extra = player.concealed.find((handTile) => normalizeTile(handTile) === normalizedPon);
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
  const normalizedTile = normalizeTile(tile);
  const four = player.concealed.filter((handTile) => normalizeTile(handTile) === normalizedTile);
  if (four.length < 4) return { state, error: 'invalid ankan' };
  removeTiles(player, four);
  player.melds.push({ kind: MeldKind.Ankan, tiles: sortHand(four) });
  revealKanDora(state);
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const rinshan = draw.drawn[0]!;
  player.concealed.push(rinshan);
  sortHand(player.concealed);
  player.lastDrawnTile = rinshan;
  state.turnSeat = seat;
  state.phase = KyokuTurnPhase.Discard;
  return { state };
}

function claimKakan(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileCode,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const ponIndex = player.melds.findIndex(
    (meld) => meld.kind === MeldKind.Pon && tileMatchesNormalized(meld.tiles[0]!, tile),
  );
  if (ponIndex < 0) return { state, error: 'no pon to upgrade' };
  removeTiles(player, [tile]);
  const pon = player.melds[ponIndex]!;
  if (pon.kind !== MeldKind.Pon) {
    throw new Error('kyoku invariant: pon upgrade target must be a pon meld');
  }
  player.melds[ponIndex] = {
    kind: MeldKind.Kakan,
    tiles: sortHand([...pon.tiles, tile]),
    calledTile: pon.calledTile,
    fromSeat: pon.fromSeat,
  };
  revealKanDora(state);
  state.phase = KyokuTurnPhase.ClaimWindow;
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
  for (const handTile of tiles) {
    const index = player.concealed.indexOf(handTile);
    if (index >= 0) player.concealed.splice(index, 1);
  }
}

function clonePlayer(player: PlayerState): PlayerState {
  return {
    ...player,
    concealed: player.concealed.slice(),
    melds: player.melds.map((meld) => ({ ...meld, tiles: [...meld.tiles] })),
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
    exhaustiveDraw: state.exhaustiveDraw
      ? {
          orderStartSeat: state.exhaustiveDraw.orderStartSeat,
          declarations: state.exhaustiveDraw.declarations.slice() as [
            boolean | null,
            boolean | null,
            boolean | null,
            boolean | null,
          ],
        }
      : null,
  };
}

function actionsEqual(left: PlayerAction, right: PlayerAction): boolean {
  if (left.kind !== right.kind) return false;
  switch (left.kind) {
    case GameActionKind.Discard:
      return (
        right.kind === GameActionKind.Discard &&
        left.tile === right.tile &&
        left.source === right.source
      );
    case GameActionKind.Riichi:
      return (
        right.kind === GameActionKind.Riichi &&
        left.tile === right.tile &&
        left.source === right.source
      );
    case GameActionKind.Ankan:
    case GameActionKind.Kakan:
      return (
        (right.kind === GameActionKind.Ankan || right.kind === GameActionKind.Kakan) &&
        left.kind === right.kind &&
        left.tile === right.tile
      );
    case GameActionKind.Chi:
      return (
        right.kind === GameActionKind.Chi &&
        left.tiles[0] === right.tiles[0] &&
        left.tiles[1] === right.tiles[1]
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
  for (const binding of bindings) {
    if (!binding) continue;
    next.players[binding.seat].playerId = binding.playerId;
    next.players[binding.seat].displayName = binding.displayName;
  }
  return next;
}
