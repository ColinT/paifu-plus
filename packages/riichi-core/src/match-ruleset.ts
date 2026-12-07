import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { ChiitoitsuModeId } from './chiitoitsu-mode.js';
import type { MatchEnginePolicy } from './match-log/match-engine-policy.js';
import type { MatchTileset } from './match-tileset.js';

/** Match preset for draw/discard and future full riichi (scoring hooks come in a follow-up PR). */
export interface MatchRuleset {
  readonly id: string;
  readonly tileset: MatchTileset;
  readonly seatCount: number;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly chiitoitsuMode?: ChiitoitsuModeId;
  readonly matchEngine: MatchEnginePolicy;
}
