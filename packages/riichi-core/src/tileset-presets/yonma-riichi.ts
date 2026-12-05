import {
  honorDefinition,
  standardSuitedId,
  suitedDefinition,
  TileCatalog,
  type TileDefinition,
} from '../tile-catalog.js';
import { Honor, Suit } from '../tile-identity.js';
import type { MatchTileset } from '../match-tileset.js';
import type { TileId } from '../tile-definition.js';

/** 34-type yonma catalog: plain tiles plus optional `.red` suited fives (separate definitions). */
export function yonmaRiichiCatalogDefinitions(includeRedFives: {
  readonly man: boolean;
  readonly pin: boolean;
  readonly sou: boolean;
}): TileDefinition[] {
  const definitions: TileDefinition[] = [];
  const redSuits: { suit: Suit; on: boolean }[] = [
    { suit: Suit.Man, on: includeRedFives.man },
    { suit: Suit.Pin, on: includeRedFives.pin },
    { suit: Suit.Sou, on: includeRedFives.sou },
  ];
  for (const { suit, on } of redSuits) {
    for (let rank = 1; rank <= 9; rank++) {
      definitions.push(suitedDefinition(suit, rank, false));
      if (rank === 5 && on) {
        definitions.push(suitedDefinition(suit, 5, true));
      }
    }
  }
  const honors: Honor[] = [
    Honor.East,
    Honor.South,
    Honor.West,
    Honor.North,
    Honor.Haku,
    Honor.Hatsu,
    Honor.Chun,
  ];
  for (const honor of honors) {
    definitions.push(honorDefinition(honor));
  }
  return definitions;
}

/** 4 copies per definition; plain numbered five becomes 3 when a `.red` sibling exists in the catalog. */
export function yonmaRiichiWallMultiset(catalog: TileCatalog): TileId[] {
  const redFivePlainIds = new Set<TileId>();
  for (const tileId of catalog.definitionIds) {
    if (!tileId.endsWith('.red')) continue;
    redFivePlainIds.add(tileId.slice(0, -'.red'.length));
  }

  const multiset: TileId[] = [];
  for (const tileId of catalog.definitionIds) {
    const copies = tileId.endsWith('.red') ? 1 : redFivePlainIds.has(tileId) ? 3 : 4;
    for (let copy = 0; copy < copies; copy++) multiset.push(tileId);
  }
  return multiset;
}

export function yonmaRiichi136Tileset(
  catalogDefinitions: readonly TileDefinition[],
  expectedLength = 136,
): MatchTileset {
  const catalog = new TileCatalog(catalogDefinitions);
  const wall = yonmaRiichiWallMultiset(catalog);
  if (wall.length !== expectedLength) {
    throw new Error(`expected ${expectedLength} wall tiles, got ${wall.length}`);
  }
  return { catalog, wall };
}

/** Ladder / Mahjong Soul–style: one red five per suit. */
export function ladderYonmaRiichiTileset(): MatchTileset {
  return yonmaRiichi136Tileset(yonmaRiichiCatalogDefinitions({ man: true, pin: true, sou: true }));
}

// re-export ids for tests/docs
export const LADDER_RED_FIVE_IDS = [
  standardSuitedId(Suit.Man, 5, true),
  standardSuitedId(Suit.Pin, 5, true),
  standardSuitedId(Suit.Sou, 5, true),
] as const;
export const LADDER_PLAIN_FIVE_IDS = [
  standardSuitedId(Suit.Man, 5, false),
  standardSuitedId(Suit.Pin, 5, false),
  standardSuitedId(Suit.Sou, 5, false),
] as const;
