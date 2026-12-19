import { RulesetId } from '../ruleset-id.js';
import { drawDiscardDemoRuleset, type DrawDiscardRuleset } from './draw-discard-ruleset.js';
import { DrawDiscardMatchLength } from './draw-discard-match-length.js';

const DRAW_DISCARD_TONPU_CPU_MOVE_DELAY_MILLISECONDS = 600;

/**
 * Full East-round tonpu on the ladder draw/discard stack: riichi dead wall, situation yaku, ura
 * dora, furiten, and standard scoring. Bakaze stays East (`kyoku.round` 0–3). Match ends after
 * East 4 unless any seat reaches 30_000 after a hand's payments apply.
 */
export const drawDiscardTonpuEastRuleset: DrawDiscardRuleset = {
  ...drawDiscardDemoRuleset,
  id: RulesetId.DrawDiscardTonpuEast,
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
