import {
  HONOR,
  identity34,
  identitiesEqual,
  type Honor,
  type Suit,
  type TileIdentity,
} from './tile-identity.js';
import type { TileDefinition, TileId, TileVariant } from './tile-definition.js';

export type { TileDefinition, TileId, TileVariant };

export class TileCatalog {
  private readonly byId = new Map<TileId, TileDefinition>();
  private readonly wireOrder: TileId[] = [];

  constructor(definitions: readonly TileDefinition[]) {
    const sorted = definitions.slice().sort((left, right) => compareDefinitions(left, right));
    for (const definition of sorted) {
      if (this.byId.has(definition.id)) {
        throw new Error(`duplicate tile definition id: ${definition.id}`);
      }
      this.byId.set(definition.id, definition);
      this.wireOrder.push(definition.id);
    }
  }

  get definitionIds(): readonly TileId[] {
    return this.wireOrder;
  }

  definition(tileId: TileId): TileDefinition {
    const definition = this.byId.get(tileId);
    if (!definition) throw new Error(`unknown tile id: ${tileId}`);
    return definition;
  }

  wireIndex(tileId: TileId): number {
    const index = this.wireOrder.indexOf(tileId);
    if (index < 0) throw new Error(`tile id not in catalog: ${tileId}`);
    return index;
  }

  fromWireIndex(index: number): TileId {
    const tileId = this.wireOrder[index];
    if (tileId === undefined) throw new Error(`wire tile index out of range: ${index}`);
    return tileId;
  }

  identity34(tileId: TileId): number {
    return identity34(this.definition(tileId).identity);
  }

  sameIdentity(left: TileId, right: TileId): boolean {
    return identitiesEqual(this.definition(left).identity, this.definition(right).identity);
  }

  countsAsAkaDora(tileId: TileId): boolean {
    return this.definition(tileId).variant.kind === 'red';
  }

  compare(left: TileId, right: TileId): number {
    const definitionCmp = compareDefinitions(this.definition(left), this.definition(right));
    return definitionCmp !== 0 ? definitionCmp : left.localeCompare(right);
  }

  /** Any catalog tile with this scoring identity (prefers standard variant). */
  representativeForIdentity34(identityIndex: number): TileId {
    for (const tileId of this.wireOrder) {
      if (identity34(this.definition(tileId).identity) === identityIndex) return tileId;
    }
    throw new Error(`no tile for identity index ${identityIndex}`);
  }
}

function compareDefinitions(left: TileDefinition, right: TileDefinition): number {
  const leftIndex = identity34(left.identity);
  const rightIndex = identity34(right.identity);
  return leftIndex - rightIndex || variantRank(left.variant) - variantRank(right.variant);
}

function variantRank(variant: TileVariant): number {
  if (variant.kind === 'standard') return 0;
  if (variant.kind === 'red') return 1;
  return 2;
}

export function standardSuitedId(suit: Suit, rank: number, red = false): TileId {
  return red ? `riichi.${suit}.${rank}.red` : `riichi.${suit}.${rank}`;
}

export function standardHonorId(honor: Honor): TileId {
  return `riichi.z.${honor}`;
}

export function suitedDefinition(suit: Suit, rank: number, red = false): TileDefinition {
  return {
    id: standardSuitedId(suit, rank, red),
    identity: { kind: 'suited', suit, rank },
    variant: red ? { kind: 'red' } : { kind: 'standard' },
  };
}

export function honorDefinition(honor: Honor): TileDefinition {
  return {
    id: standardHonorId(honor),
    identity: { kind: 'honor', honor },
    variant: { kind: 'standard' },
  };
}

export function standardRiichiTileDefinitions(redFiveIds: readonly TileId[]): TileDefinition[] {
  const definitions: TileDefinition[] = [];
  for (const suit of ['m', 'p', 's'] as const) {
    for (let rank = 1; rank <= 9; rank++) {
      definitions.push(suitedDefinition(suit, rank, false));
      if (rank === 5 && redFiveIds.includes(standardSuitedId(suit, 5, true))) {
        definitions.push(suitedDefinition(suit, 5, true));
      }
    }
  }
  const honors: Honor[] = ['east', 'south', 'west', 'north', 'haku', 'hatsu', 'chun'];
  for (const honor of honors) {
    definitions.push(honorDefinition(honor));
  }
  return definitions;
}

export function buildRiichiTileMultiset(
  catalog: TileCatalog,
  redFiveIds: readonly TileId[],
): TileId[] {
  const plainForRed = new Set<TileId>();
  for (const redId of redFiveIds) {
    if (!redId.endsWith('.red')) throw new Error(`red five id must end with .red: ${redId}`);
    plainForRed.add(redId.slice(0, -'.red'.length));
  }

  const multiset: TileId[] = [];
  for (const tileId of catalog.definitionIds) {
    const copies = redFiveIds.includes(tileId) ? 1 : plainForRed.has(tileId) ? 3 : 4;
    for (let copy = 0; copy < copies; copy++) multiset.push(tileId);
  }
  return multiset;
}

/** @internal scoring helpers re-export identity constants */
export { HONOR, MAN, PIN, SOU } from './tile-identity.js';
