import { Wind } from '@paifu/game-protocol';

export function isDealerSeatWind(seatWind: Wind): boolean {
  return seatWind === Wind.East;
}
