/** Opaque catalog token for one physical tile type in a match. */
export type TileId = string;

export interface TileDefinition {
  readonly id: TileId;
  readonly label: string;
}
