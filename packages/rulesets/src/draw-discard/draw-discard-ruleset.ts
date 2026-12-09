import { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { MatchRuleset } from '@paifu/riichi-core';
import { RulesetId } from '../ruleset-id.js';
import { drawDiscardMatchEngine } from './draw-discard-match-engine.js';
import { LADDER_YONMA_OPEN_CALL_POLICY } from './draw-discard-open-call-policy.js';
import { ladderYonmaDrawDiscardTileset } from './yonma-ladder-catalog.js';

/** One-kyoku draw/discard with chi and pon calls (no wins or payments yet). */
export const drawDiscardDemoRuleset: MatchRuleset = {
  id: RulesetId.DrawDiscardDemo,
  tileset: ladderYonmaDrawDiscardTileset(),
  seatCount: 4,
  normalHandSize: 14,
  diceCount: 2,
  startingScore: 25_000,
  exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode.Automatic,
  openCallPolicy: LADDER_YONMA_OPEN_CALL_POLICY,
  matchEngine: drawDiscardMatchEngine,
};

export const drawDiscardDemoDisplayName = 'Draw/discard demo (one kyoku)';
