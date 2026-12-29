import { GameActionKind, KyokuTurnPhase } from '@paifu/game-protocol';
import type {
  KyokuState,
  MatchRuleset,
  OriginalSeat,
  TileGameAction,
  TileId,
} from '@paifu/riichi-core';
import { createCpuSeatObservation } from './cpu-seat-observation.js';
import { getCpuPushFoldMode } from './get-cpu-push-fold-mode.js';
import { pickCpuClaimWindowAction } from './pick-cpu-claim-window-action.js';
import { pickCpuDiscardAction } from './pick-cpu-discard-action.js';
import { pickCpuRiichiActionIfWorthwhile } from './pick-cpu-riichi-action.js';
import { pickCpuSelfKanActionIfWorthwhile } from './pick-cpu-kan-action.js';

function getRandomLegalAction(legalActions: readonly TileGameAction[]): TileGameAction {
  const index = Math.floor(Math.random() * legalActions.length);
  const action = legalActions[index];
  if (action === undefined) {
    throw new Error('getRandomLegalAction requires non-empty legal actions');
  }
  return action;
}

export function isCpuTileGameActionPolicySupported(ruleset: MatchRuleset): boolean {
  return ruleset.openCallPolicy !== null;
}

export function pickCpuTileGameAction(
  kyoku: KyokuState,
  originalSeat: OriginalSeat,
  legalActions: readonly TileGameAction[],
  ruleset: MatchRuleset,
  tileCatalog: readonly TileId[],
): TileGameAction {
  if (legalActions.length === 0) {
    throw new Error('pickCpuTileGameAction requires legal actions');
  }

  if (!isCpuTileGameActionPolicySupported(ruleset)) {
    return getRandomLegalAction(legalActions);
  }

  const cpuCharacterId = ruleset.getDefaultCpuCharacterId();
  const cpuDecisionProfile = ruleset.getCpuDecisionProfile(cpuCharacterId);

  if (kyoku.phase === KyokuTurnPhase.ClaimWindow) {
    const observation = createCpuSeatObservation(kyoku, originalSeat, tileCatalog);
    return pickCpuClaimWindowAction(
      kyoku,
      originalSeat,
      legalActions,
      ruleset,
      observation,
      cpuDecisionProfile,
    );
  }

  const tsumoAction = legalActions.find((action) => action.kind === GameActionKind.Tsumo);
  if (tsumoAction !== undefined) {
    return tsumoAction;
  }

  const observation = createCpuSeatObservation(kyoku, originalSeat, tileCatalog);
  const pushFoldMode = getCpuPushFoldMode(kyoku, originalSeat, observation, ruleset);

  const selfKan = pickCpuSelfKanActionIfWorthwhile(
    kyoku,
    originalSeat,
    legalActions,
    ruleset,
    observation,
  );
  if (selfKan !== null) {
    return selfKan;
  }

  const riichi = pickCpuRiichiActionIfWorthwhile(
    kyoku,
    originalSeat,
    legalActions,
    ruleset,
    observation,
    pushFoldMode,
    cpuDecisionProfile,
  );
  if (riichi !== null) {
    return riichi;
  }

  const discardActions = legalActions.filter((action) => action.kind === GameActionKind.Discard);
  if (discardActions.length > 0) {
    return pickCpuDiscardAction(
      kyoku,
      originalSeat,
      legalActions,
      ruleset,
      observation,
      pushFoldMode,
      cpuDecisionProfile,
    );
  }

  return getRandomLegalAction(legalActions);
}
