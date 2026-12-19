/** Snapshot / kernel riichi posture for one seated player (mutually exclusive modes). */
export enum PlayerRiichiDeclaration {
  None = 'none',
  Riichi = 'riichi',
  DoubleRiichi = 'double_riichi',
  OpenRiichi = 'open_riichi',
  DoubleOpenRiichi = 'double_open_riichi',
}

export function isPlayerInRiichi(declaration: PlayerRiichiDeclaration): boolean {
  return declaration !== PlayerRiichiDeclaration.None;
}
