import type { RiichiRuleset } from '../riichi-ruleset.js';
import { defaultChiitoitsuMode } from '../scoring/chiitoitsu.js';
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
import type { PlayerAction, LegalAction } from '../actions.js';
import type { HandEndSummary } from '../hand-end-summary.js';
import type { KyokuState } from '../kyoku-state.js';
import type { PlayerState } from '../player-state.js';
import { roundWindSeat } from '../kyoku-state.js';
import type { SeatIndex } from '../seat.js';
import { nextSeat, relativeSeat } from '../seat.js';
import { drawFromWall, shuffleWall, sortHand } from '../wall.js';
import { tileMatchesNormalized, waitingTiles } from '../hand-analysis.js';
import { isLegalWin } from '../scoring/legal-win.js';
import type { TileId } from '../tile-definition.js';
import type { DeclaredMeld } from '../meld.js';
import {
  isHonorIdentity,
  suitedIdentity,
  suitedRankOfIdentity,
  suitedSuitOfIdentity,
  type TileIdentity,
} from '../tile-identity.js';
import { gameActionFromWire, gameActionToWire, type TileGameAction } from '../wire-game-action.js';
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
  const catalog = context.ruleset.tileset.catalog;
  const wall = shuffleWall([...context.ruleset.tileset.wall], seededRandom(context.seed));

  const dealerSeat = roundWindSeat(context.round);
  const players = createPlayers(context, dealerSeat);

  const { drawn: deadWall, remaining: liveWall } = drawFromWall(wall, 14);
  const doraIndicators = [deadWall[4]!];
  const uraIndicators = [deadWall[5]!];

  for (let seat = 0; seat < 4; seat++) {
    const count = seat === dealerSeat ? 14 : 13;
    const draw = drawFromWall(liveWall, count);
    liveWall.length = 0;
    liveWall.push(...draw.remaining);
    players[seat as SeatIndex].concealed = sortHand(catalog, draw.drawn);
  }

  const state: KyokuState = {
    tileCatalog: catalog,
    chiitoitsuMode: context.ruleset.scoring.chiitoitsuMode ?? defaultChiitoitsuMode(),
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
    openRiichi: false,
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

  const catalog = state.tileCatalog;
  const decoded = gameActionFromWire(catalog, action);
  const legal = getLegalTileActions(state, seat, ruleset);
  if (!legal.some((candidate) => tileActionsEqual(candidate, decoded))) {
    return { state, error: 'illegal action' };
  }

  const next = cloneState(state);

  switch (decoded.kind) {
    case GameActionKind.Discard:
      return discardTile(next, seat, decoded.tile, decoded.source, ruleset);
    case GameActionKind.Riichi:
      return declareRiichi(next, seat, decoded.tile, decoded.source, ruleset);
    case GameActionKind.Tsumo:
      return winByTsumo(next, seat, ruleset);
    case GameActionKind.Ron:
      return winByRon(next, seat, ruleset);
    case GameActionKind.Pass:
      return passClaimWindow(next, seat, ruleset);
    case GameActionKind.Pon:
      return claimPon(next, seat);
    case GameActionKind.Chi:
      return claimChi(next, seat, decoded.tiles);
    case GameActionKind.Ankan:
      return claimAnkan(next, seat, decoded.tile);
    case GameActionKind.Daiminkan:
      return claimDaiminkan(next, seat);
    case GameActionKind.Kakan:
      return claimKakan(next, seat, decoded.tile);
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
  const catalog = state.tileCatalog;
  return getLegalTileActions(state, seat, ruleset).map((action) =>
    gameActionToWire(catalog, action),
  );
}

function getLegalTileActions(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): TileGameAction[] {
  if (state.phase === KyokuTurnPhase.Ended) return [];

  const catalog = state.tileCatalog;
  const actions: TileGameAction[] = [];
  if (state.phase === KyokuTurnPhase.ExhaustiveDraw && state.turnSeat === seat) {
    actions.push({ kind: GameActionKind.DeclareTenpai }, { kind: GameActionKind.DeclareNoten });
    return actions;
  }
  if (state.phase === KyokuTurnPhase.ExhaustiveDraw) return [];

  const player = state.players[seat];

  if (state.phase === KyokuTurnPhase.Discard && state.turnSeat === seat) {
    for (const candidateTile of distinctDiscardCandidates(catalog, player)) {
      if (canOfferTsumogiriDiscard(player, candidateTile)) {
        actions.push({
          kind: GameActionKind.Discard,
          tile: candidateTile,
          source: DiscardSource.Tsumogiri,
        });
      }
      if (canOfferTedashiDiscard(catalog, player, candidateTile)) {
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
        isTenpaiAfterDiscard(catalog, player, candidateTile, ruleset)
      ) {
        if (canOfferTsumogiriDiscard(player, candidateTile)) {
          actions.push({
            kind: GameActionKind.Riichi,
            tile: candidateTile,
            source: DiscardSource.Tsumogiri,
          });
        }
        if (canOfferTedashiDiscard(catalog, player, candidateTile)) {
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
      if (isLegalWin(state, seat, true, winTile, ruleset)) {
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
    if (isLegalWin(state, seat, false, called, ruleset)) {
      actions.push({ kind: GameActionKind.Ron });
    }
    if (canPon(catalog, player, called)) actions.push({ kind: GameActionKind.Pon });
    if (canDaiminkan(catalog, player, called)) actions.push({ kind: GameActionKind.Daiminkan });
    if (relativeSeat(seat, state.lastDiscard.seat) === 1 && canChi(catalog, player, called)) {
      const chis = chiOptions(catalog, player, called);
      for (const tiles of chis) actions.push({ kind: GameActionKind.Chi, tiles });
    }
    actions.push({ kind: GameActionKind.Pass });
  }

  if (state.phase === KyokuTurnPhase.Discard && state.turnSeat === seat && !player.riichi) {
    for (const candidateTile of ankanCandidates(catalog, player)) {
      actions.push({ kind: GameActionKind.Ankan, tile: candidateTile });
    }
    for (const candidateTile of kakanCandidates(catalog, player)) {
      actions.push({ kind: GameActionKind.Kakan, tile: candidateTile });
    }
  }

  return actions;
}

function distinctDiscardCandidates(
  catalog: KyokuState['tileCatalog'],
  player: PlayerState,
): TileId[] {
  const seen = new Set<TileIdentity>();
  const out: TileId[] = [];
  for (const handTile of player.concealed) {
    const identity = catalog.tileIdentity(handTile);
    if (seen.has(identity)) continue;
    seen.add(identity);
    out.push(handTile);
  }
  return out.sort((left, right) => catalog.compare(left, right));
}

function isTenpaiAfterDiscard(
  catalog: KyokuState['tileCatalog'],
  player: PlayerState,
  discard: TileId,
  ruleset: RiichiRuleset,
): boolean {
  const remaining = player.concealed.filter((handTile) => handTile !== discard);
  if (remaining.length % 3 !== 1) return false;
  const mode = ruleset.scoring.chiitoitsuMode ?? defaultChiitoitsuMode();
  return waitingTiles(catalog, remaining, player.melds.length, mode).length > 0;
}

function discardTile(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileId,
  source: DiscardSource,
  _ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const catalog = state.tileCatalog;
  const validation = validateDiscardSource(catalog, player, tile, source);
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
  tile: TileId,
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
  const summary = scoreHandEnd(ruleset, state, seat, HandEndKind.Tsumo, winningTile);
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
  drawnPlayer.concealed = sortHand(state.tileCatalog, drawnPlayer.concealed);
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

function countSameIdentity(
  catalog: KyokuState['tileCatalog'],
  tiles: readonly TileId[],
  target: TileId,
): number {
  let matchCount = 0;
  for (const handTile of tiles) {
    if (catalog.sameIdentity(handTile, target)) matchCount++;
  }
  return matchCount;
}

function canPon(catalog: KyokuState['tileCatalog'], player: PlayerState, called: TileId): boolean {
  return countSameIdentity(catalog, player.concealed, called) >= 2;
}

function canDaiminkan(
  catalog: KyokuState['tileCatalog'],
  player: PlayerState,
  called: TileId,
): boolean {
  return countSameIdentity(catalog, player.concealed, called) === 3;
}

function canChi(catalog: KyokuState['tileCatalog'], player: PlayerState, called: TileId): boolean {
  return chiOptions(catalog, player, called).length > 0;
}

function chiOptions(
  catalog: KyokuState['tileCatalog'],
  player: PlayerState,
  called: TileId,
): [TileId, TileId][] {
  const calledIdentity = catalog.tileIdentity(called);
  if (isHonorIdentity(calledIdentity)) return [];
  const suit = suitedSuitOfIdentity(calledIdentity);
  const calledRank = suitedRankOfIdentity(calledIdentity);
  if (suit === null || calledRank === null) return [];
  const options: [TileId, TileId][] = [];
  const tryRankPair = (leftRank: number, rightRank: number) => {
    const pair = findTwoTiles(
      catalog,
      player,
      suitedIdentity(suit, leftRank),
      suitedIdentity(suit, rightRank),
    );
    if (pair) options.push(pair);
  };
  if (calledRank >= 3) tryRankPair(calledRank - 2, calledRank - 1);
  if (calledRank >= 2 && calledRank <= 8) tryRankPair(calledRank - 1, calledRank + 1);
  if (calledRank <= 7) tryRankPair(calledRank + 1, calledRank + 2);
  return options;
}

function findTwoTiles(
  catalog: KyokuState['tileCatalog'],
  player: PlayerState,
  identityA: TileIdentity,
  identityB: TileIdentity,
): [TileId, TileId] | null {
  const firstTile = player.concealed.find(
    (handTile) => catalog.tileIdentity(handTile) === identityA,
  );
  const secondTile = player.concealed.find(
    (handTile) => catalog.tileIdentity(handTile) === identityB && handTile !== firstTile,
  );
  if (firstTile === undefined || secondTile === undefined) return null;
  return [firstTile, secondTile];
}

function claimPon(state: KyokuState, seat: SeatIndex): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const player = state.players[seat];
  const catalog = state.tileCatalog;
  const fromHand = player.concealed
    .filter((handTile) => catalog.sameIdentity(handTile, called))
    .slice(0, 2);
  removeTiles(player, fromHand);
  const meld: DeclaredMeld = {
    kind: MeldKind.Pon,
    tiles: sortHand(catalog, [called, ...fromHand]),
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
  tiles: readonly [TileId, TileId],
): { state: KyokuState; error?: string } {
  const called = state.lastDiscard!.tile;
  const catalog = state.tileCatalog;
  removeTiles(state.players[seat], [...tiles]);
  const meld: DeclaredMeld = {
    kind: MeldKind.Chi,
    tiles: sortHand(catalog, [called, tiles[0], tiles[1]]),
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
  const catalog = state.tileCatalog;
  const fromHand = player.concealed.filter((handTile) => catalog.sameIdentity(handTile, called));
  removeTiles(player, fromHand);
  const meld: DeclaredMeld = {
    kind: MeldKind.Daiminkan,
    tiles: sortHand(catalog, [called, ...fromHand]),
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

function ankanCandidates(catalog: KyokuState['tileCatalog'], player: PlayerState): TileId[] {
  const representativeByIdentity = new Map<TileIdentity, TileId>();
  for (const handTile of player.concealed) {
    representativeByIdentity.set(catalog.tileIdentity(handTile), handTile);
  }
  const out: TileId[] = [];
  for (const [identity, representative] of representativeByIdentity) {
    const tileCount = player.concealed.filter(
      (handTile) => catalog.tileIdentity(handTile) === identity,
    ).length;
    if (tileCount === 4) out.push(representative);
  }
  return out;
}

function kakanCandidates(catalog: KyokuState['tileCatalog'], player: PlayerState): TileId[] {
  const out: TileId[] = [];
  for (const meld of player.melds) {
    if (meld.kind !== MeldKind.Pon) continue;
    const ponTile = meld.tiles[0]!;
    const extra = player.concealed.find((handTile) => catalog.sameIdentity(handTile, ponTile));
    if (extra !== undefined) out.push(extra);
  }
  return out;
}

function claimAnkan(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileId,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const catalog = state.tileCatalog;
  const four = player.concealed.filter((handTile) => catalog.sameIdentity(handTile, tile));
  if (four.length < 4) return { state, error: 'invalid ankan' };
  removeTiles(player, four);
  player.melds.push({ kind: MeldKind.Ankan, tiles: sortHand(catalog, four) });
  revealKanDora(state);
  const draw = drawFromWall(state.wall, 1);
  state.wall = draw.remaining;
  const rinshan = draw.drawn[0]!;
  player.concealed.push(rinshan);
  player.concealed = sortHand(catalog, player.concealed);
  player.lastDrawnTile = rinshan;
  state.turnSeat = seat;
  state.phase = KyokuTurnPhase.Discard;
  return { state };
}

function claimKakan(
  state: KyokuState,
  seat: SeatIndex,
  tile: TileId,
): { state: KyokuState; error?: string } {
  const player = state.players[seat];
  const catalog = state.tileCatalog;
  const ponIndex = player.melds.findIndex(
    (meld) => meld.kind === MeldKind.Pon && tileMatchesNormalized(catalog, meld.tiles[0]!, tile),
  );
  if (ponIndex < 0) return { state, error: 'no pon to upgrade' };
  removeTiles(player, [tile]);
  const pon = player.melds[ponIndex]!;
  if (pon.kind !== MeldKind.Pon) {
    throw new Error('kyoku invariant: pon upgrade target must be a pon meld');
  }
  player.melds[ponIndex] = {
    kind: MeldKind.Kakan,
    tiles: sortHand(catalog, [...pon.tiles, tile]),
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

function removeTiles(player: PlayerState, tiles: readonly TileId[]): void {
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
    tileCatalog: state.tileCatalog,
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

function tileActionsEqual(left: TileGameAction, right: TileGameAction): boolean {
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
