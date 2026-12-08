import type { ExhaustiveDrawDeclarationMode } from '@paifu/game-protocol';
import type { MatchEnginePolicy } from './match-log/match-engine-policy.js';
import type { MatchTileset } from './match-tileset.js';

/** Match preset for draw/discard and future full riichi (scoring hooks come in a follow-up PR). */
export interface MatchRuleset {
  readonly id: string;
  readonly tileset: MatchTileset;
  readonly seatCount: number;
  /** Maximum concealed tiles when the hand is full (includes the separated draw / tsumo slot). */
  readonly maxConcealedHandTiles: number;
  readonly startingScore: number;
  readonly exhaustiveDrawDeclarationMode: ExhaustiveDrawDeclarationMode;
  readonly matchEngine: MatchEnginePolicy;
}
