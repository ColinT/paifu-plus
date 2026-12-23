import {
  getWindDisplayLabel,
  getWindForCompassSeatIndex,
  HandEndPaymentParticipant,
  ORIGINAL_SEATS_COMPASS_ORDER,
  type HandEndPaymentParty,
} from '@paifu/game-protocol';

export function getHandEndPaymentPartyLabel(party: HandEndPaymentParty): string {
  if (party === HandEndPaymentParticipant.Bank) {
    return 'Table';
  }
  const chairIndex = ORIGINAL_SEATS_COMPASS_ORDER.indexOf(party);
  const wind = getWindForCompassSeatIndex(chairIndex);
  return wind === undefined ? party : getWindDisplayLabel(wind);
}
