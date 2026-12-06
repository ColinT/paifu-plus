import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type { HandEndSummary } from '../hand-end-summary.js';
import type { ExhaustiveDrawProgress, KyokuState } from '../kyoku-state.js';
import type { RiichiRuleset } from '../riichi-ruleset.js';
import { scoreExhaustiveDrawHandEnd } from './hand-end.js';
import type { SeatIndex } from '../seat.js';
import { isTenpai } from '../scoring/decompose.js';
import { defaultChiitoitsuMode } from '../scoring/chiitoitsu.js';
import { scoringTileCounts } from '../scoring/scoring-tile.js';
import type { TileCatalog } from '../tile-catalog.js';
import { tileFromWire } from '../wire-tile.js';

export function playerTenpaiAtExhaustiveDraw(
  state: KyokuState,
  seat: SeatIndex,
  ruleset: RiichiRuleset,
): boolean {
  const player = state.players[seat];
  const chiitoitsuMode = ruleset.scoring.chiitoitsuMode ?? defaultChiitoitsuMode();
  return isTenpai(
    scoringTileCounts(state.tileCatalog, player.concealed),
    player.melds.length,
    ruleset.scoringShape,
    chiitoitsuMode,
  );
}

/** Wall is empty — begin per-seat tenpai/noten declarations in turn order. */
export function enterExhaustiveDrawDeclarationPhase(state: KyokuState): KyokuState {
  if (state.turnSeat === null) {
    throw new Error('exhaustive draw requires a turn seat');
  }
  return {
    ...state,
    phase: KyokuTurnPhase.ExhaustiveDraw,
    exhaustiveDraw: {
      orderStartSeat: state.turnSeat,
      declarations: [null, null, null, null],
    },
  };
}

function nextDeclarationSeat(progress: ExhaustiveDrawProgress): SeatIndex | null {
  for (let offset = 0; offset < 4; offset++) {
    const seat = ((progress.orderStartSeat + offset) % 4) as SeatIndex;
    if (progress.declarations[seat] === null) return seat;
  }
  return null;
}

export function validateExhaustiveDrawDeclaration(
  state: KyokuState,
  seat: SeatIndex,
  declaredTenpai: boolean,
  ruleset: RiichiRuleset,
): string | null {
  const actualTenpai = playerTenpaiAtExhaustiveDraw(state, seat, ruleset);
  if (declaredTenpai && !actualTenpai) return 'hand is not tenpai';
  if (!declaredTenpai && actualTenpai) return 'hand is tenpai';
  return null;
}

export function applyExhaustiveDrawDeclaration(
  state: KyokuState,
  seat: SeatIndex,
  declaredTenpai: boolean,
  ruleset: RiichiRuleset,
): { state: KyokuState; error?: string } {
  if (state.phase !== KyokuTurnPhase.ExhaustiveDraw || state.exhaustiveDraw === null) {
    return { state, error: 'not in exhaustive draw declaration phase' };
  }
  if (state.turnSeat !== seat) {
    return { state, error: 'not your turn to declare tenpai or noten' };
  }
  const validation = validateExhaustiveDrawDeclaration(state, seat, declaredTenpai, ruleset);
  if (validation) return { state, error: validation };

  const declarations =
    state.exhaustiveDraw.declarations.slice() as ExhaustiveDrawProgress['declarations'];
  declarations[seat] = declaredTenpai;
  const progress: ExhaustiveDrawProgress = {
    orderStartSeat: state.exhaustiveDraw.orderStartSeat,
    declarations,
  };

  const nextSeat = nextDeclarationSeat(progress);
  if (nextSeat !== null) {
    return {
      state: {
        ...state,
        turnSeat: nextSeat,
        exhaustiveDraw: progress,
      },
    };
  }

  const tenpaiFlags = declarations.map((value) => value === true) as [
    boolean,
    boolean,
    boolean,
    boolean,
  ];
  const summary = scoreExhaustiveDrawHandEnd(ruleset, state, tenpaiFlags);
  return finishExhaustiveDraw(state, summary, progress);
}

function finishExhaustiveDraw(
  state: KyokuState,
  summary: HandEndSummary,
  progress: ExhaustiveDrawProgress,
): { state: KyokuState } {
  const players = state.players.map((player, seatIndex) => ({
    ...player,
    score: player.score + summary.scoreDeltas[seatIndex],
  })) as KyokuState['players'];
  return {
    state: {
      ...state,
      players,
      exhaustiveDraw: progress,
      handEnd: summary,
      phase: KyokuTurnPhase.Ended,
      turnSeat: null,
    },
  };
}

export function inferExhaustiveDrawDeclarationKind(
  catalog: TileCatalog,
  concealedWire: readonly number[],
  meldCount: number,
  ruleset: RiichiRuleset,
): GameActionKind.DeclareTenpai | GameActionKind.DeclareNoten {
  const concealed = concealedWire.map((wire) => tileFromWire(catalog, wire));
  const chiitoitsuMode = ruleset.scoring.chiitoitsuMode ?? defaultChiitoitsuMode();
  return isTenpai(
    scoringTileCounts(catalog, concealed),
    meldCount,
    ruleset.scoringShape,
    chiitoitsuMode,
  )
    ? GameActionKind.DeclareTenpai
    : GameActionKind.DeclareNoten;
}
