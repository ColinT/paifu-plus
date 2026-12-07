import {
  TileCatalog,
  type MatchTileset,
  type TileDefinition,
  type TileId,
} from '@paifu/riichi-core';

const RED_FIVE_SUFFIX = '.red';

function suitedDefinitions(suit: 'man' | 'pin' | 'sou', withRedFive: boolean): TileDefinition[] {
  const definitions: TileDefinition[] = [];
  for (let rank = 1; rank <= 9; rank++) {
    definitions.push({ id: `${suit}.${rank}`, label: `${rank}${suit[0]}` });
    if (rank === 5 && withRedFive) {
      definitions.push({ id: `${suit}.5${RED_FIVE_SUFFIX}`, label: `${rank}${suit[0]}*` });
    }
  }
  return definitions;
}

const HONOR_DEFINITIONS: readonly TileDefinition[] = [
  { id: 'honor.east', label: 'E' },
  { id: 'honor.south', label: 'S' },
  { id: 'honor.west', label: 'W' },
  { id: 'honor.north', label: 'N' },
  { id: 'honor.haku', label: 'P' },
  { id: 'honor.hatsu', label: 'F' },
  { id: 'honor.chun', label: 'C' },
];

export const LADDER_YONMA_TILE_DEFINITIONS: readonly TileDefinition[] = [
  ...suitedDefinitions('man', true),
  ...suitedDefinitions('pin', true),
  ...suitedDefinitions('sou', true),
  ...HONOR_DEFINITIONS,
];

function buildYonmaWallMultiset(catalog: TileCatalog): TileId[] {
  const redSiblingPlainIds = new Set<TileId>();
  for (const tileId of catalog.definitionIds) {
    if (tileId.endsWith(RED_FIVE_SUFFIX)) {
      redSiblingPlainIds.add(tileId.slice(0, -RED_FIVE_SUFFIX.length));
    }
  }

  const multiset: TileId[] = [];
  for (const tileId of catalog.definitionIds) {
    const isRed = tileId.endsWith(RED_FIVE_SUFFIX);
    const copies = isRed ? 1 : redSiblingPlainIds.has(tileId) ? 3 : 4;
    for (let copy = 0; copy < copies; copy++) multiset.push(tileId);
  }
  return multiset;
}

/** Ladder / Mahjong Soul–style yonma: three red fives, 136 tiles. */
export function ladderYonmaDrawDiscardTileset(): MatchTileset {
  const catalog = new TileCatalog(LADDER_YONMA_TILE_DEFINITIONS);
  const wall = buildYonmaWallMultiset(catalog);
  if (wall.length !== 136) {
    throw new Error(`expected 136 wall tiles, got ${wall.length}`);
  }
  return { catalog, wall };
}
