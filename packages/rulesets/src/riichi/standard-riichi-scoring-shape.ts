import { WaitType } from '@paifu/riichi-core';
import type { ScoringShapePolicy, TileIdentity } from '@paifu/riichi-core';
import {
  HONOR_TILE_IDENTITIES,
  Suit,
  TERMINAL_TILE_IDENTITIES,
  suitedIdentity,
  isHonorIdentity,
  isTerminalIdentity,
  isTerminalOrHonorIdentity,
} from '@paifu/riichi-core';

type SuitedMeta = { readonly suit: Suit; readonly rank: number };

const SUITED_META: ReadonlyMap<TileIdentity, SuitedMeta> = (() => {
  const map = new Map<TileIdentity, SuitedMeta>();
  for (const suit of [Suit.Man, Suit.Pin, Suit.Sou]) {
    for (let rank = 1; rank <= 9; rank++) {
      map.set(suitedIdentity(suit, rank), { suit, rank });
    }
  }
  return map;
})();

const SEQUENCE_BY_ANCHOR: ReadonlyMap<TileIdentity, readonly TileIdentity[]> = (() => {
  const map = new Map<TileIdentity, TileIdentity[]>();
  for (const suit of [Suit.Man, Suit.Pin, Suit.Sou]) {
    for (let start = 1; start <= 7; start++) {
      const sequence = [
        suitedIdentity(suit, start),
        suitedIdentity(suit, start + 1),
        suitedIdentity(suit, start + 2),
      ] as const;
      map.set(sequence[0]!, [...sequence]);
    }
  }
  return map;
})();

const CHI_HAND_PAIRS: ReadonlyMap<
  TileIdentity,
  readonly (readonly [TileIdentity, TileIdentity])[]
> = (() => {
  const map = new Map<TileIdentity, (readonly [TileIdentity, TileIdentity])[]>();
  for (const suit of [Suit.Man, Suit.Pin, Suit.Sou]) {
    for (let start = 1; start <= 7; start++) {
      const sequence = [
        suitedIdentity(suit, start),
        suitedIdentity(suit, start + 1),
        suitedIdentity(suit, start + 2),
      ] as const;
      for (let index = 0; index < 3; index++) {
        const called = sequence[index]!;
        const handA = sequence[(index + 1) % 3]!;
        const handB = sequence[(index + 2) % 3]!;
        const list = map.get(called) ?? [];
        list.push([handA, handB]);
        map.set(called, list);
      }
    }
  }
  return map;
})();

const STANDARD_SUITS = [Suit.Man, Suit.Pin, Suit.Sou] as const;

function meta(tile: TileIdentity): SuitedMeta | null {
  return SUITED_META.get(tile) ?? null;
}

/** Standard ladder / yonma riichi shape (sequences, flush, chi table). */
export const standardRiichiScoringShape: ScoringShapePolicy = {
  canSequenceAnchor(anchor) {
    return SEQUENCE_BY_ANCHOR.has(anchor);
  },

  sequenceFromAnchor(anchor) {
    return SEQUENCE_BY_ANCHOR.get(anchor) ?? null;
  },

  sequenceContainsTile(anchor, tile) {
    const members = SEQUENCE_BY_ANCHOR.get(anchor);
    if (!members) return anchor === tile;
    return members.includes(tile);
  },

  classifySequenceWait(anchor, winningTile, members) {
    const middle = members[1]!;
    const last = members[2]!;
    if (winningTile === middle) return WaitType.Kanchan;
    const anchorMeta = meta(anchor);
    const lastMeta = meta(last);
    if (winningTile === anchor && anchorMeta?.rank === 7) return WaitType.Penchan;
    if (winningTile === last && lastMeta?.rank === 3) return WaitType.Penchan;
    return WaitType.Ryanmen;
  },

  isHonor: isHonorIdentity,
  isSuited(tile) {
    return !HONOR_TILE_IDENTITIES.has(tile);
  },
  isTerminal: isTerminalIdentity,
  isTerminalOrHonor: isTerminalOrHonorIdentity,

  suitedGroup(tile) {
    return meta(tile)?.suit ?? null;
  },

  suitedRank(tile) {
    return meta(tile)?.rank ?? null;
  },

  chiHandIdentityPairs(called) {
    return CHI_HAND_PAIRS.get(called) ?? [];
  },

  hasSanshokuSequences(sequences) {
    for (const sequence of sequences) {
      if (this.isHonor(sequence.anchor)) continue;
      const rank = this.suitedRank(sequence.anchor);
      if (rank === null) continue;
      const suitsWith = new Set(
        sequences
          .filter((other) => this.isSuited(other.anchor) && this.suitedRank(other.anchor) === rank)
          .map((other) => this.suitedGroup(other.anchor)),
      );
      if (suitsWith.size === 3) return true;
    }
    return false;
  },

  hasSanshokuTriplets(triplets) {
    for (const triplet of triplets) {
      if (this.isHonor(triplet.anchor)) continue;
      const rank = this.suitedRank(triplet.anchor);
      if (rank === null) continue;
      const suitsWith = new Set(
        triplets
          .filter((other) => this.isSuited(other.anchor) && this.suitedRank(other.anchor) === rank)
          .map((other) => this.suitedGroup(other.anchor)),
      );
      if (suitsWith.size === 3) return true;
    }
    return false;
  },

  hasIttsuu(sequences) {
    for (const suit of STANDARD_SUITS) {
      const starts = new Set(
        sequences
          .filter((sequence) => this.suitedGroup(sequence.anchor) === suit)
          .map((sequence) => this.suitedRank(sequence.anchor)),
      );
      if (starts.has(1) && starts.has(4) && starts.has(7)) return true;
    }
    return false;
  },

  isChuurenPoutou(tiles) {
    const suited = tiles.filter((tile) => this.isSuited(tile));
    if (suited.length !== tiles.length) return false;
    const groups = new Set(suited.map((tile) => this.suitedGroup(tile)));
    if (groups.size !== 1) return false;
    const counts = new Array<number>(9).fill(0);
    for (const tile of suited) {
      const rank = this.suitedRank(tile);
      if (rank === null) return false;
      counts[rank - 1]!++;
    }
    const need = [3, 1, 1, 1, 1, 1, 1, 1, 3];
    for (let index = 0; index < 9; index++) {
      if (counts[index]! < need[index]!) return false;
    }
    return true;
  },
};
