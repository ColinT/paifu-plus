import { createGameRulesetRegistration } from '../game-ruleset-registration.js';
import { RulesetRegistryMember } from '../ruleset-registry-member.js';
import { drawDiscardDemoRuleset, type DrawDiscardRuleset } from './draw-discard-ruleset.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';

export const drawDiscardTonpuEastRulesetWireId = 'draw-discard-tonpu-east' as const;

const DRAW_DISCARD_TONPU_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * East-round tonpu on the ladder draw/discard stack (riichi dead wall, situation yaku, ura dora,
 * furiten, standard scoring). East 1–4 always plays (`kyoku.round` 0–3). If nobody has 30k,
 * South 1–4 sudden death (`round` 4–7); 30k during South ends immediately; South 4 is final (no
 * West). Remaining riichi sticks at match end go to first place (tie: East, then South, West, North).
 */
export const drawDiscardTonpuEastRuleset: DrawDiscardRuleset = {
  ...drawDiscardDemoRuleset,
  id: drawDiscardTonpuEastRulesetWireId,
  matchLength: DrawDiscardMatchLength.TonpuEast,
  cpuMoveDelayMilliseconds: DRAW_DISCARD_TONPU_CPU_MOVE_DELAY_MILLISECONDS,
  getGameActionMeldTiles(action, candidateTiles, existingMelds, meldPreviewContext) {
    return drawDiscardDemoRuleset.getGameActionMeldTiles(
      action,
      candidateTiles,
      existingMelds,
      meldPreviewContext,
    );
  },
  getSnapshotMeldForViewer(meld, meldOwnerOriginalSeat, viewerOriginalSeat) {
    return drawDiscardDemoRuleset.getSnapshotMeldForViewer(
      meld,
      meldOwnerOriginalSeat,
      viewerOriginalSeat,
    );
  },
};

export const drawDiscardTonpuEastDisplayName = 'Draw/discard tonpu (East only)';

export const drawDiscardTonpuEastGameRulesetRegistration = createGameRulesetRegistration({
  registryMember: RulesetRegistryMember.DrawDiscardTonpuEast,
  displayName: drawDiscardTonpuEastDisplayName,
  matchRuleset: drawDiscardTonpuEastRuleset,
});
