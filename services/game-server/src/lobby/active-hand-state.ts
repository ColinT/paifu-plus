import type { MatchRecord } from '@paifu/riichi-core';

export enum ActiveHandKind {
  Absent = 'absent',
  Present = 'present',
}

export type ActiveHandState =
  | { readonly kind: ActiveHandKind.Absent }
  | { readonly kind: ActiveHandKind.Present; readonly record: MatchRecord };
