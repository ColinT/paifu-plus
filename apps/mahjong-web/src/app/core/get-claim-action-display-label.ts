import { GameActionKind, getTileDisplayLabel, type GameAction } from '@paifu/game-protocol';

export function getClaimActionDisplayLabel(action: GameAction): string {
  switch (action.kind) {
    case GameActionKind.Pass:
      return 'Pass';
    case GameActionKind.Pon:
      return 'Pon';
    case GameActionKind.Chi:
      return `Chi ${getTileDisplayLabel(action.tiles[0])} · ${getTileDisplayLabel(action.tiles[1])}`;
    default:
      return action.kind;
  }
}

export function getClaimActionTrackKey(action: GameAction): string {
  if (action.kind === GameActionKind.Chi) {
    return `${action.kind}:${action.tiles[0]}:${action.tiles[1]}`;
  }
  return action.kind;
}
