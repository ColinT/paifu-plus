import type { TileIdentity } from './tile-identity.js';
import type { WaitType } from './scoring/wait-type.js';

/** Ruleset-owned hand shape: sequences, flush groups, chi geometry, yaku pattern helpers. */
export interface ScoringShapePolicy {
  canSequenceAnchor(anchor: TileIdentity): boolean;
  sequenceFromAnchor(anchor: TileIdentity): readonly TileIdentity[] | null;
  sequenceContainsTile(anchor: TileIdentity, tile: TileIdentity): boolean;

  classifySequenceWait(
    anchor: TileIdentity,
    winningTile: TileIdentity,
    members: readonly TileIdentity[],
  ): WaitType;

  isHonor(tile: TileIdentity): boolean;
  isSuited(tile: TileIdentity): boolean;
  isTerminal(tile: TileIdentity): boolean;
  isTerminalOrHonor(tile: TileIdentity): boolean;

  /** Flush group id (`m` / `p` / `s` for standard riichi); `null` for honors. */
  suitedGroup(tile: TileIdentity): string | null;
  suitedRank(tile: TileIdentity): number | null;

  hasSanshokuSequences(sequences: readonly { readonly anchor: TileIdentity }[]): boolean;
  hasSanshokuTriplets(triplets: readonly { readonly anchor: TileIdentity }[]): boolean;
  hasIttsuu(sequences: readonly { readonly anchor: TileIdentity }[]): boolean;
  isChuurenPoutou(tiles: readonly TileIdentity[]): boolean;

  /** Other two identities taken from hand when `called` is the chi discard. */
  chiHandIdentityPairs(called: TileIdentity): readonly (readonly [TileIdentity, TileIdentity])[];
}
