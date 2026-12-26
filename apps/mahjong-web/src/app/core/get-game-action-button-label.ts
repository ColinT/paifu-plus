import { GameActionKind, type GameAction } from '@paifu/game-protocol';

export function getGameActionButtonLabel(action: GameAction): string {
  switch (action.kind) {
    case GameActionKind.Pass:
      return 'Pass';
    case GameActionKind.Ron:
      return 'Ron';
    case GameActionKind.Tsumo:
      return 'Tsumo';
    case GameActionKind.Pon:
      return 'Pon';
    case GameActionKind.Chi:
      return 'Chi';
    case GameActionKind.Daiminkan:
      return 'Kan';
    case GameActionKind.Ankan:
      return 'Ankan';
    case GameActionKind.Kakan:
      return 'Kakan';
    case GameActionKind.Riichi:
      return 'Riichi';
    case GameActionKind.Discard:
      return 'Discard';
    case GameActionKind.DeclareTenpai:
      return 'Tenpai';
    case GameActionKind.DeclareNoten:
      return 'Noten';
    case GameActionKind.Kyuushu:
      return 'Kyuushu';
    default: {
      const exhaustive: never = action;
      return exhaustive;
    }
  }
}
