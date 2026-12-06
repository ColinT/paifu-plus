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
  DeclareTenpai = 'declare_tenpai',
  DeclareNoten = 'declare_noten',
  /** Nine-terminal abortive draw (first turn after first draw). */
  Kyuushu = 'kyuushu',
}
