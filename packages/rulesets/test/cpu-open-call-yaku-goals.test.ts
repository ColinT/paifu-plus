import { describe, expect, it } from 'vitest';
import { GameActionKind, PlayerRiichiDeclaration } from '@paifu/game-protocol';
import { TileId } from '@paifu/tiles';
import { createKyokuPlayers, OriginalSeat, sortHand, type KyokuState } from '@paifu/riichi-core';
import { buildTsumoReadyState } from './cpu-test-fixtures.js';
import {
  getLegalClaimWindowActions,
  openClaimWindowAfterDiscard,
} from '../src/riichi/claim-replay.js';
import { createCpuSeatObservation } from '../src/riichi/cpu/cpu-seat-observation.js';
import { pickCpuClaimWindowAction } from '../src/riichi/cpu/pick-cpu-claim-window-action.js';
import { createCpuOpenHandYakuContextFromKyoku } from '../src/riichi/cpu/yaku-goal/create-cpu-open-hand-yaku-context-from-kyoku.js';
import { LADDER_CPU_DECISION_PROFILE } from '../src/riichi/cpu/ladder-cpu-decision-profile.js';
import { getCpuAchievableOpenYakuGoals } from '../src/riichi/cpu/yaku-goal/get-cpu-achievable-yaku-goals.js';
import { getCpuOpenHandYakuContextAfterOpenCall } from '../src/riichi/cpu/yaku-goal/get-cpu-open-hand-yaku-context-after-open-call.js';
import { isCpuOpenCallWorthwhile } from '../src/riichi/cpu/yaku-goal/is-cpu-open-call-worthwhile.js';
import { kyokuGameRuleset } from '../src/riichi/kyoku-ruleset.js';
import { ladderYonmaTileset } from '../src/riichi/yonma-ladder-catalog.js';

function buildClaimWindowKyoku(options: {
  readonly discarder: OriginalSeat;
  readonly caller: OriginalSeat;
  readonly callerConcealed: readonly TileId[];
  readonly discardedTileId: TileId;
}): KyokuState {
  const catalog = ladderYonmaTileset().catalog;
  const players = createKyokuPlayers((originalSeat) => ({
    originalSeat,
    playerId: '',
    displayName: '',
    score: 25_000,
    concealedTileIds:
      originalSeat === options.caller ? sortHand(catalog, [...options.callerConcealed]) : [],
    melds: [],
    discards: [],
    lastDrawnTile: null,
    riichiDeclaration: PlayerRiichiDeclaration.None,
  }));
  let kyoku: KyokuState = {
    ...buildTsumoReadyState(),
    players,
    turnOriginalSeat: options.discarder,
  };
  kyoku = openClaimWindowAfterDiscard(kyoku, options.discarder, options.discardedTileId);
  return kyoku;
}

describe('cpu open call yaku goals', () => {
  it('accepts yakuhai pon on third dragon', () => {
    const callerConcealed = sortHand(ladderYonmaTileset().catalog, [
      TileId.HonorHaku,
      TileId.HonorHaku,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man5,
      TileId.Man6,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Pin5,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou9,
    ]);
    const kyoku = buildClaimWindowKyoku({
      discarder: OriginalSeat.East,
      caller: OriginalSeat.South,
      callerConcealed,
      discardedTileId: TileId.HonorHaku,
    });
    const observation = createCpuSeatObservation(
      kyoku,
      OriginalSeat.South,
      ladderYonmaTileset().catalog,
    );
    const legal = getLegalClaimWindowActions(kyoku, OriginalSeat.South, kyokuGameRuleset);
    const action = pickCpuClaimWindowAction(
      kyoku,
      OriginalSeat.South,
      legal,
      kyokuGameRuleset,
      observation,
      LADDER_CPU_DECISION_PROFILE,
    );
    expect(action.kind).toBe(GameActionKind.Pon);
  });

  it('passes on honor pon with no open yaku plan', () => {
    const callerConcealed = sortHand(ladderYonmaTileset().catalog, [
      TileId.HonorNorth,
      TileId.HonorNorth,
      TileId.Man2,
      TileId.Man3,
      TileId.Man4,
      TileId.Man5,
      TileId.Man6,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Pin5,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou9,
    ]);
    const kyoku = buildClaimWindowKyoku({
      discarder: OriginalSeat.East,
      caller: OriginalSeat.South,
      callerConcealed,
      discardedTileId: TileId.HonorNorth,
    });
    const observation = createCpuSeatObservation(
      kyoku,
      OriginalSeat.South,
      ladderYonmaTileset().catalog,
    );
    const legal = getLegalClaimWindowActions(kyoku, OriginalSeat.South, kyokuGameRuleset);
    const action = pickCpuClaimWindowAction(
      kyoku,
      OriginalSeat.South,
      legal,
      kyokuGameRuleset,
      observation,
      LADDER_CPU_DECISION_PROFILE,
    );
    expect(action.kind).toBe(GameActionKind.Pass);
  });

  it('passes on chi that breaks all simples with no other open goal', () => {
    const callerConcealed = sortHand(ladderYonmaTileset().catalog, [
      TileId.Man1,
      TileId.Man2,
      TileId.Man4,
      TileId.Man5,
      TileId.Man6,
      TileId.Pin3,
      TileId.Pin4,
      TileId.Pin5,
      TileId.Sou7,
      TileId.Sou8,
      TileId.Sou9,
      TileId.Pin6,
      TileId.Pin7,
    ]);
    const kyoku = buildClaimWindowKyoku({
      discarder: OriginalSeat.East,
      caller: OriginalSeat.South,
      callerConcealed,
      discardedTileId: TileId.Man3,
    });
    const observation = createCpuSeatObservation(
      kyoku,
      OriginalSeat.South,
      ladderYonmaTileset().catalog,
    );
    const legal = getLegalClaimWindowActions(kyoku, OriginalSeat.South, kyokuGameRuleset);
    const chiAction = legal.find((entry) => entry.kind === GameActionKind.Chi);
    expect(chiAction).toBeDefined();
    if (chiAction === undefined || chiAction.kind !== GameActionKind.Chi) {
      throw new Error('expected chi');
    }
    const beforeContext = createCpuOpenHandYakuContextFromKyoku(kyoku, OriginalSeat.South);
    const afterContext = getCpuOpenHandYakuContextAfterOpenCall(
      kyoku,
      OriginalSeat.South,
      chiAction,
      kyokuGameRuleset,
    );
    const openGoals = getCpuAchievableOpenYakuGoals(kyokuGameRuleset, afterContext);
    expect(openGoals.length).toBe(0);
    expect(
      isCpuOpenCallWorthwhile(
        kyokuGameRuleset,
        LADDER_CPU_DECISION_PROFILE,
        kyoku,
        beforeContext,
        afterContext,
        observation,
        chiAction,
      ),
    ).toBe(false);
    const action = pickCpuClaimWindowAction(
      kyoku,
      OriginalSeat.South,
      legal,
      kyokuGameRuleset,
      observation,
      LADDER_CPU_DECISION_PROFILE,
    );
    expect(action.kind).toBe(GameActionKind.Pass);
  });
});
