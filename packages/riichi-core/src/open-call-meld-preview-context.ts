import type { OriginalSeat } from './seats/original-seat.js';

export enum OpenCallMeldPreviewContextKind {
  Absent = 'absent',
  ClaimWindow = 'claimWindow',
}

export type OpenCallMeldPreviewContext =
  | { readonly kind: OpenCallMeldPreviewContextKind.Absent }
  | {
      readonly kind: OpenCallMeldPreviewContextKind.ClaimWindow;
      readonly callerOriginalSeat: OriginalSeat;
      readonly discarderOriginalSeat: OriginalSeat;
    };

export function createAbsentOpenCallMeldPreviewContext(): OpenCallMeldPreviewContext {
  return { kind: OpenCallMeldPreviewContextKind.Absent };
}

export function createClaimWindowOpenCallMeldPreviewContext(
  callerOriginalSeat: OriginalSeat,
  discarderOriginalSeat: OriginalSeat,
): OpenCallMeldPreviewContext {
  return {
    kind: OpenCallMeldPreviewContextKind.ClaimWindow,
    callerOriginalSeat,
    discarderOriginalSeat,
  };
}
