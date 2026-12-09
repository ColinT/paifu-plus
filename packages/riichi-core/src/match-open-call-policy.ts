import { GameActionKind } from '@paifu/game-protocol';

/** Ruleset-owned open-call availability and priority (ron / kan extend later). */
export type MatchOpenCallPolicy = {
  /** Highest priority first when multiple seats call on the same discard. */
  readonly callKindPriorityHighestFirst: readonly GameActionKind[];
};
