/** Open meld shape on `match_snapshot` player melds. */
export enum MeldKind {
  Chi = 'chi',
  Pon = 'pon',
  Ankan = 'ankan',
  Daiminkan = 'daiminkan',
  Kakan = 'kakan',
}

export const MELD_KIND_VALUES: ReadonlySet<string> = new Set(Object.values(MeldKind) as string[]);
