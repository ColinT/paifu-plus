import { MeldKind } from '@paifu/game-protocol';
import type { PlayerState } from './player-state.js';

function isOpenMeldKind(kind: MeldKind): boolean {
  switch (kind) {
    case MeldKind.Chi:
    case MeldKind.Pon:
    case MeldKind.Daiminkan:
    case MeldKind.Kakan:
      return true;
    case MeldKind.Ankan:
      return false;
  }
}

/** True when no open meld (ankan alone does not break menzen). */
export function isPlayerMenzen(player: PlayerState): boolean {
  return !player.melds.some((meld) => isOpenMeldKind(meld.kind));
}
