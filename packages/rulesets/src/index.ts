import './load-hard-coded-rulesets.js';

export {
  getCompleteHandSizeForRulesetId,
  getNormalHandSizeForRulesetId,
  getOpenCallTilePlacementModeForRulesetId,
  getRulesetDisplayNameForRulesetId,
  getSeatCountForRulesetId,
  getRulesetService,
  RulesetService,
} from './ruleset-service.js';
export { registerMatchRuleset } from './register-match-ruleset.js';
export type { RegisteredMatchRuleset } from './registered-match-ruleset.js';
export { getHandEndRonWinnersInDealInOrder } from './riichi/get-hand-end-ron-winners-in-deal-in-order.js';
export { riichiMatchEngine } from './riichi/match-engine.js';
export { OpenCallTilePlacementMode } from '@paifu/riichi-core';
export { kyokuGameRuleset, kyokuRulesetWireId } from './riichi/kyoku-ruleset.js';
export { tonpuGameRuleset, tonpuRulesetWireId } from './riichi/tonpu-ruleset.js';
export { hanchanGameRuleset, hanchanRulesetWireId } from './riichi/hanchan-ruleset.js';
export { LADDER_YONMA_RED_TILE_IDS } from './riichi/yonma-ladder-catalog.js';
export { isSameGameAction } from './game-action-equality.js';
export { getAutoRiichiTsumogiriDiscardGameAction } from './riichi/get-auto-riichi-tsumogiri-discard-game-action.js';
