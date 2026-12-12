import { GameActionKind } from '@paifu/game-protocol';
import type { OpenCallTilePlacementMode } from './open-call-tile-placement-mode.js';

/** Ruleset-owned open-call availability, priority, and meld layout (ron / kan extend later). */
export type MatchOpenCallPolicy = {
  /** Highest priority first when multiple seats call on the same discard. */
  readonly callKindPriorityHighestFirst: readonly GameActionKind[];
  /** How open-call melds rotate and position their called tile — see {@link OpenCallTilePlacementMode}. */
  readonly tilePlacementMode: OpenCallTilePlacementMode;
};
