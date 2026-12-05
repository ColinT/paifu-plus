/** How a hand ended (`match_snapshot.kyoku.handEnd.kind`). */
export enum HandEndKind {
  Tsumo = 'tsumo',
  Ron = 'ron',
  Ryuukyoku = 'ryuukyoku',
}

export const HAND_END_KIND_VALUES: ReadonlySet<string> = new Set(
  Object.values(HandEndKind) as string[],
);
