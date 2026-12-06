/** Per-seat status during exhaustive-draw declaration (wire-safe). */
export enum ExhaustiveDrawDeclarationStatus {
  /** Has not declared yet (concealed from others until their turn passes). */
  Pending = 'pending',
  Tenpai = 'tenpai',
  Noten = 'noten',
}
