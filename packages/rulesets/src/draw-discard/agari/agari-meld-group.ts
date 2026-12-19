import type { TileId } from '@paifu/tiles';
import { AgariMeldGroupKind } from './agari-meld-group-kind.js';

export type AgariMeldGroup = {
  readonly kind: AgariMeldGroupKind;
  readonly tileIds: readonly TileId[];
};
