/** Whether a discard is the freshly drawn tile (tsumogiri) or from the existing hand (tedashi). */
export enum DiscardSource {
  Tsumogiri = 'tsumogiri',
  Tedashi = 'tedashi',
}

export const DISCARD_SOURCE_VALUES: ReadonlySet<string> = new Set(
  Object.values(DiscardSource) as string[],
);
