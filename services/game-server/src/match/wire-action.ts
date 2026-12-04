import type { GameActionWire } from '@paifu/game-protocol';
import type { PlayerAction } from '@paifu/riichi-core';

export function toPlayerAction(wire: GameActionWire): PlayerAction {
  switch (wire.kind) {
    case 'discard':
      return { kind: 'discard', tile: wire.tile };
    case 'riichi':
      return { kind: 'riichi', tile: wire.tile };
    case 'tsumo':
      return { kind: 'tsumo' };
    case 'ron':
      return { kind: 'ron' };
    case 'pass':
      return { kind: 'pass' };
    case 'pon':
      return { kind: 'pon' };
    case 'chi':
      return { kind: 'chi', tiles: wire.tiles };
    case 'ankan':
      return { kind: 'ankan', tile: wire.tile };
    case 'daiminkan':
      return { kind: 'daiminkan' };
    case 'kakan':
      return { kind: 'kakan', tile: wire.tile };
  }
}

export function toGameActionWire(action: PlayerAction): GameActionWire {
  switch (action.kind) {
    case 'discard':
      return { kind: 'discard', tile: action.tile };
    case 'riichi':
      return { kind: 'riichi', tile: action.tile };
    case 'tsumo':
      return { kind: 'tsumo' };
    case 'ron':
      return { kind: 'ron' };
    case 'pass':
      return { kind: 'pass' };
    case 'pon':
      return { kind: 'pon' };
    case 'chi':
      return { kind: 'chi', tiles: action.tiles };
    case 'ankan':
      return { kind: 'ankan', tile: action.tile };
    case 'daiminkan':
      return { kind: 'daiminkan' };
    case 'kakan':
      return { kind: 'kakan', tile: action.tile };
  }
}
