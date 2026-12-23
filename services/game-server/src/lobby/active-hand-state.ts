import type { MatchRecord } from '@paifu/riichi-core';
import type { PendingAfterHandEnd } from './pending-after-hand-end.js';

export enum ActiveHandKind {
  Absent = 'absent',
  Present = 'present',
}

export type ActiveHandState =
  | { readonly kind: ActiveHandKind.Absent }
  | {
      readonly kind: ActiveHandKind.Present;
      readonly record: MatchRecord;
      readonly pendingAfterHandEnd?: PendingAfterHandEnd;
    };
