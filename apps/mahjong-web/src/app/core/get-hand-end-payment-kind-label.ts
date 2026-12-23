import { HandEndPaymentKind } from '@paifu/game-protocol';

export function getHandEndPaymentKindLabel(kind: HandEndPaymentKind): string {
  switch (kind) {
    case HandEndPaymentKind.Hand:
      return 'Hand';
    case HandEndPaymentKind.Honba:
      return 'Honba';
    case HandEndPaymentKind.TableRiichiSticks:
      return 'Riichi sticks';
    case HandEndPaymentKind.RiichiDeposit:
      return 'Riichi deposit';
    case HandEndPaymentKind.MatchRiichiPot:
      return 'Match riichi pot';
    case HandEndPaymentKind.RyuukyokuNoten:
      return 'Noten payment';
    default: {
      const _exhaustive: never = kind;
      return String(_exhaustive);
    }
  }
}
