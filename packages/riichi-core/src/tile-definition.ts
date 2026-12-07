import { TileId } from './tile-id.js';

export { TileId };

export interface TileDefinition {
  readonly id: TileId;
  readonly label: string;
}
