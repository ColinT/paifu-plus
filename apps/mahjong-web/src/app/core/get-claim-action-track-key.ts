import { GameActionKind, type GameAction } from '@paifu/game-protocol';

export function getClaimActionTrackKey(action: GameAction): string {
  if (action.kind === GameActionKind.Chi) {
    return `${action.kind}:${action.tiles[0]}:${action.tiles[1]}`;
  }
  return action.kind;
}
