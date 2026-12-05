import { GameActionKind, type GameActionWire } from '@paifu/game-protocol';
import type { PlayerAction } from '@paifu/riichi-core';

export function toPlayerAction(wire: GameActionWire): PlayerAction {
  switch (wire.kind) {
    case GameActionKind.Discard:
      return { kind: GameActionKind.Discard, tile: wire.tile, source: wire.source };
    case GameActionKind.Riichi:
      return { kind: GameActionKind.Riichi, tile: wire.tile, source: wire.source };
    case GameActionKind.Tsumo:
      return { kind: GameActionKind.Tsumo };
    case GameActionKind.Ron:
      return { kind: GameActionKind.Ron };
    case GameActionKind.Pass:
      return { kind: GameActionKind.Pass };
    case GameActionKind.Pon:
      return { kind: GameActionKind.Pon };
    case GameActionKind.Chi:
      return { kind: GameActionKind.Chi, tiles: wire.tiles };
    case GameActionKind.Ankan:
      return { kind: GameActionKind.Ankan, tile: wire.tile };
    case GameActionKind.Daiminkan:
      return { kind: GameActionKind.Daiminkan };
    case GameActionKind.Kakan:
      return { kind: GameActionKind.Kakan, tile: wire.tile };
    case GameActionKind.DeclareTenpai:
      return { kind: GameActionKind.DeclareTenpai };
    case GameActionKind.DeclareNoten:
      return { kind: GameActionKind.DeclareNoten };
  }
}

export function toGameActionWire(action: PlayerAction): GameActionWire {
  switch (action.kind) {
    case GameActionKind.Discard:
      return { kind: GameActionKind.Discard, tile: action.tile, source: action.source };
    case GameActionKind.Riichi:
      return { kind: GameActionKind.Riichi, tile: action.tile, source: action.source };
    case GameActionKind.Tsumo:
      return { kind: GameActionKind.Tsumo };
    case GameActionKind.Ron:
      return { kind: GameActionKind.Ron };
    case GameActionKind.Pass:
      return { kind: GameActionKind.Pass };
    case GameActionKind.Pon:
      return { kind: GameActionKind.Pon };
    case GameActionKind.Chi:
      return { kind: GameActionKind.Chi, tiles: action.tiles };
    case GameActionKind.Ankan:
      return { kind: GameActionKind.Ankan, tile: action.tile };
    case GameActionKind.Daiminkan:
      return { kind: GameActionKind.Daiminkan };
    case GameActionKind.Kakan:
      return { kind: GameActionKind.Kakan, tile: action.tile };
    case GameActionKind.DeclareTenpai:
      return { kind: GameActionKind.DeclareTenpai };
    case GameActionKind.DeclareNoten:
      return { kind: GameActionKind.DeclareNoten };
  }
}
