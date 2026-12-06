import { createStandardMatchPayments, type MatchPaymentsPolicy } from '@paifu/riichi-core';

/** Standard Japanese four-player riichi honba / noten / riichi-stick values. */
export const standardMatchPayments: MatchPaymentsPolicy = createStandardMatchPayments({
  riichiDeposit: 1000,
  riichiStickPayout: 1000,
  honbaTsumoPerPayer: 100,
  honbaRonFromLoser: 300,
  exhaustiveDrawPool: 3000,
});
