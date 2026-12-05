/** Player intent on the authoritative match (wire + domain). */
export enum GameActionKind {
  Discard = 'discard',
  Riichi = 'riichi',
  Tsumo = 'tsumo',
  Ron = 'ron',
  Pass = 'pass',
  Pon = 'pon',
  Chi = 'chi',
  Ankan = 'ankan',
  Daiminkan = 'daiminkan',
  Kakan = 'kakan',
}

export const GAME_ACTION_KIND_VALUES: ReadonlySet<string> = new Set(
  Object.values(GameActionKind) as string[],
);
