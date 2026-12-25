import { createGameRulesetRegistration } from '../game-ruleset-registration.js';
import { RulesetRegistryMember } from '../ruleset-registry-member.js';
import { drawDiscardDemoRuleset, type DrawDiscardRuleset } from './draw-discard-ruleset.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';

export const drawDiscardHanchanYonmaRulesetWireId = 'draw-discard-hanchan-yonma' as const;

const DRAW_DISCARD_HANCHAN_YONMA_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * Standard East + South hanchan on the ladder draw/discard stack (riichi dead wall, situation yaku,
 * ura dora, furiten, standard scoring). East 1–4 always plays, then South 1–4 always plays — no
 * 30k early exit after East 4 or during South. Match ends after South 4 (non-renchan advances to
 * West 1 only as the ended match round index); no West round is dealt. Remaining
 * riichi sticks at match end go to first place (tie: East, then South, West, North).
 */
export const drawDiscardHanchanYonmaRuleset: DrawDiscardRuleset = {
  ...drawDiscardDemoRuleset,
  id: drawDiscardHanchanYonmaRulesetWireId,
  matchLength: DrawDiscardMatchLength.HanchanYonma,
  cpuMoveDelayMilliseconds: DRAW_DISCARD_HANCHAN_YONMA_CPU_MOVE_DELAY_MILLISECONDS,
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

export const drawDiscardHanchanYonmaDisplayName = 'Riichi hanchan (East + South, yonma)';

export const drawDiscardHanchanYonmaGameRulesetRegistration = createGameRulesetRegistration({
  registryMember: RulesetRegistryMember.DrawDiscardHanchanYonma,
  displayName: drawDiscardHanchanYonmaDisplayName,
  matchRuleset: drawDiscardHanchanYonmaRuleset,
});
